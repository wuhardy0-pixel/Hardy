# Fixed script that runs inside Fusion. It builds only what PLAN says, in a new document it creates itself.
import adsk.core, adsk.fusion, math, json
F = adsk.fusion; P3 = adsk.core.Point3D.create; VS = adsk.core.ValueInput.createByString
NEW, JOIN, CUT = (F.FeatureOperations.NewBodyFeatureOperation, F.FeatureOperations.JoinFeatureOperation, F.FeatureOperations.CutFeatureOperation)
HOR, VER = F.DimensionOrientations.HorizontalDimensionOrientation, F.DimensionOrientations.VerticalDimensionOrientation

SKIP = []; SAME = {}
def pin(sk, p, x, y):
    """tie a point to the origin with formulas, so it moves when a size changes"""
    g, d, o = sk.geometricConstraints, sk.sketchDimensions, sk.originPoint
    if x['e'] is None and y['e'] is None: g.addCoincident(p, o); return
    for c, ori, line in ((x, HOR, g.addVerticalPoints), (y, VER, g.addHorizontalPoints)):
        try:
            key = (sk.name, ori, c['e'], c['v'] < 0); twin = SAME.get(key)
            if c['e'] is None: line(p, o)
            elif twin: line(p, twin)         # same formula as an earlier point: line up with it
            else:
                SAME[key] = p
                q = p.geometry; d.addDistanceDimension(o, p, ori, P3(q.x / 2 + .3, q.y / 2 + .3, 0)).parameter.expression = c['e']
        except RuntimeError as e:            # already fixed by something else; the resize check proves it
            if 'OVER_CONSTRAIN' not in str(e): raise
            SKIP.append('%s (%.3f, %.3f) %s' % (sk.name, p.geometry.x * 10, p.geometry.y * 10, c['e']))

def draw(sk, L):
    if 'circle' in L:
        c = L['circle']; k = sk.sketchCurves.sketchCircles.addByCenterRadius(P3(c['x']['v'] / 10, c['y']['v'] / 10, 0), c['r']['v'] / 10)
        pin(sk, k.centerSketchPoint, c['x'], c['y']); sk.sketchDimensions.addRadialDimension(k, P3(c['x']['v'] / 10 + .5, c['y']['v'] / 10 + .5, 0)).parameter.expression = c['r']['e']; return
    ends = {k for s in L['segs'] for k in (s['a'], s['b'])}; at = lambda k: P3(L['pts'][k]['x']['v'] / 10, L['pts'][k]['y']['v'] / 10, 0)
    pts = [sk.sketchPoints.add(at(k)) if k in ends else None for k in range(len(L['pts']))]; arcs = []; ctrl = []
    for s in L['segs']:
        if s['t'] == 'L': sk.sketchCurves.sketchLines.addByTwoPoints(pts[s['a']], pts[s['b']])
        elif s['t'] == 'A': arcs.append((sk.sketchCurves.sketchArcs.addByThreePoints(pts[s['a']], P3(s['mid'][0] / 10, s['mid'][1] / 10, 0), pts[s['b']]), s))
        else:                                # a curve: its own control points are what must be tied to the sizes
            sp = sk.sketchCurves.sketchControlPointSplines.add([pts[s['a']], at(s['p']), at(s['q']), pts[s['b']]], F.SplineDegrees.SplineDegreeThree); cp = list(sp.controlPoints)
            for c, k in zip(cp, (s['a'], s['p'], s['q'], s['b'])):
                if k in ends:
                    if c != pts[k]:
                        try: sk.geometricConstraints.addCoincident(c, pts[k])
                        except RuntimeError as e:   # already the same point; the resize check proves the joins
                            if 'already been applied' not in str(e): raise
                else: ctrl.append((c, L['pts'][k]))
    for k, p in enumerate(pts):
        if p: pin(sk, p, L['pts'][k]['x'], L['pts'][k]['y'])
    for c, q in ctrl: pin(sk, c, q['x'], q['y'])
    for arc, s in arcs:                      # one freedom is left in each arc: hold its centre, or set its radius
        c = arc.centerSketchPoint; g = sk.geometricConstraints; tries = []
        if abs(c.geometry.y) < 1e-5: tries.append(lambda: g.addHorizontalPoints(c, sk.originPoint))
        if abs(c.geometry.x) < 1e-5: tries.append(lambda: g.addVerticalPoints(c, sk.originPoint))
        tries.append(lambda: setattr(sk.sketchDimensions.addRadialDimension(arc, P3(c.geometry.x + .5, c.geometry.y + .5, 0)).parameter, 'expression', s['r']['e']))
        for t in tries:
            if arc.isFullyConstrained and c.isFullyConstrained: break
            try: t()
            except Exception: pass

def lay_out(root, layout):
    """for printing: turn each part over if asked, sit it on the bed (z = 0) and move its middle to (x, y) mm, apart from the others"""
    tm = F.TemporaryBRepManager.get(); V3 = adsk.core.Vector3D.create
    for L in layout:
        b = root.bRepBodies.itemByName(L['body']); m = adsk.core.Matrix3D.create()
        if L['flip']: m.setToRotation(math.pi, V3(1, 0, 0), P3(0, 0, 0))
        t = tm.copy(b); tm.transform(t, m); bb = t.boundingBox
        s = adsk.core.Matrix3D.create(); s.translation = V3(L['x'] / 10 - (bb.minPoint.x + bb.maxPoint.x) / 2, L['y'] / 10 - (bb.minPoint.y + bb.maxPoint.y) / 2, -bb.minPoint.z); m.transformBy(s)
        col = adsk.core.ObjectCollection.create(); col.add(b); mi = root.features.moveFeatures.createInput2(col); mi.defineAsFreeMove(m); root.features.moveFeatures.add(mi)
    out = {}
    for b in root.bRepBodies:
        bb = b.boundingBox; out[b.name] = [round(v * 10, 2) for v in (bb.minPoint.x, bb.minPoint.y, bb.minPoint.z, bb.maxPoint.x, bb.maxPoint.y, bb.maxPoint.z)]
    return out

MADE = []; LOOSE = []
def build():
    doc = app.documents.add(adsk.core.DocumentTypes.FusionDesignDocumentType)
    MADE.append(doc); des = F.Design.cast(app.activeProduct); des.designType = F.DesignTypes.ParametricDesignType; root = des.rootComponent
    for p in PLAN['params']: des.userParameters.add(p['name'], VS(p['e']), 'mm', p['code'] + ': ' + p['note'])
    bodies, full = {}, []
    for f in PLAN['feats']:
        sk = root.sketches.add(root.xZConstructionPlane if f.get('spin') else root.xYConstructionPlane); sk.name = f"{f['body']} sketch {f['id']}"
        for L in f['loops']: draw(sk, L)
        ok = bool(sk.isFullyConstrained); loose = []
        if not ok:                           # name what is still free
            for e in list(sk.sketchPoints) + list(sk.sketchCurves):
                if not e.isFullyConstrained and not getattr(e, 'isReference', False): loose.append(e.objectType.split('::')[-1] + (' (%.3f, %.3f)' % (e.geometry.x * 10, e.geometry.y * 10) if hasattr(e, 'geometry') and hasattr(e.geometry, 'x') else ''))
        full.append(ok); LOOSE.append(loose); prof = None
        for pr in sk.profiles:
            if pr.profileLoops.count == (2 if any(L.get('hole') for L in f['loops']) else 1) or sk.profiles.count == 1: prof = pr; break
        if sk.profiles.count > 2 or prof is None: raise Exception(f"{sk.name}: the outline crosses itself ({sk.profiles.count} areas)")
        if f.get('spin'):                    # an outline on the XZ plane, spun a full turn around the upright axis
            ei = root.features.revolveFeatures.createInput(prof, root.zConstructionAxis, {'new': NEW, 'join': JOIN, 'cut': CUT}[f['op']])
            ei.setAngleExtent(False, VS('360 deg'))
            if f['op'] != 'new': ei.participantBodies = [bodies[f['body']]]
            ex = root.features.revolveFeatures.add(ei)
        else:
            ei = root.features.extrudeFeatures.createInput(prof, {'new': NEW, 'join': JOIN, 'cut': CUT}[f['op']])
            ei.setOneSideExtent(F.DistanceExtentDefinition.create(VS(f['depth']['e'])), F.ExtentDirections.PositiveExtentDirection)
            if f['from']['e'] is not None: ei.startExtent = F.OffsetStartDefinition.create(VS(f['from']['e']))
            if f['op'] != 'new': ei.participantBodies = [bodies[f['body']]]
            ex = root.features.extrudeFeatures.add(ei); ex.name = f"{f['body']} {f['op']} {f['id']}"; sk.isVisible = False
        if f['op'] == 'new': bodies[f['body']] = ex.bodies.item(0); ex.bodies.item(0).name = f['body']
        if f.get('repeat'):                  # copies of this one feature, evenly around the center
            axis = root.zConstructionAxis
            if f.get('about'):               # an upright axis through the repeat center: where two planes, set by the sizes, cross
                def plane(base, c, k):
                    if c['e'] is None: return base
                    n = getattr(base.geometry.normal, k); pin_ = root.constructionPlanes.createInput()
                    pin_.setByOffset(base, VS(c['e'] if n > 0 else '-(' + c['e'] + ')')); q = root.constructionPlanes.add(pin_); q.isLightBulbOn = False; return q
                ax, ay = f['about']; ai = root.constructionAxes.createInput()
                ai.setByTwoPlanes(plane(root.yZConstructionPlane, ax, 'x'), plane(root.xZConstructionPlane, ay, 'y')); axis = root.constructionAxes.add(ai); axis.isLightBulbOn = False
            col = adsk.core.ObjectCollection.create(); col.add(ex); pi = root.features.circularPatternFeatures.createInput(col, axis)
            pi.quantity = adsk.core.ValueInput.createByReal(f['repeat']); pi.totalAngle = VS('360 deg'); pi.isSymmetric = False
            pat = root.features.circularPatternFeatures.add(pi); pat.name = f"{f['body']} repeat {f['id']}"
    def measure():
        out = {}
        for b in root.bRepBodies:
            bb = b.boundingBox; out[b.name] = {'volume': b.physicalProperties.volume * 1000, 'size': [(bb.maxPoint.x - bb.minPoint.x) * 10, (bb.maxPoint.y - bb.minPoint.y) * 10, (bb.maxPoint.z - bb.minPoint.z) * 10], 'solid': b.isSolid}
        return out
    res = {'loose': LOOSE, 'skipped': SKIP, 'doc': doc.name, 'sketches_fully_set': full, 'now': measure()}; m = des.userParameters.itemByName(PLAN['master']['name']); keep = m.expression
    for k in ('min', 'max'): m.expression = f"{PLAN['master'][k]} mm"; res[k] = measure()
    m.expression = keep; res['back'] = measure(); res['problems'] = [t.name for t in des.timeline if t.healthState != F.FeatureHealthStates.HealthyFeatureHealthState]
    res['overlaps'] = []
    if root.bRepBodies.count > 1:
        col = adsk.core.ObjectCollection.create(); [col.add(b) for b in root.bRepBodies]
        for x in des.analyzeInterference(des.createInterferenceInput(col)): res['overlaps'].append(x.entityOne.name + ' and ' + x.entityTwo.name)
    if PRINT:
        import os
        if PLAN.get('layout'):
            res['laid_out'] = lay_out(root, PLAN['layout']); bx = list(res['laid_out'].values())
            res['print_overlaps'] = [i for i in range(len(bx)) for j in range(i + 1, len(bx)) if bx[i][0] < bx[j][3] and bx[j][0] < bx[i][3] and bx[i][1] < bx[j][4] and bx[j][1] < bx[i][4]]
            if res['print_overlaps'] or any(abs(q[2]) > 1e-3 for q in bx): raise Exception('The parts are not laid out apart and flat for printing: ' + json.dumps(res['laid_out']))
        os.makedirs(OUT + '/print', exist_ok=True); em = des.exportManager
        if not em.execute(em.createC3MFExportOptions(root, f'{OUT}/print/{PRINT}.3mf')): raise Exception('Fusion did not write the 3MF')
        for b in root.bRepBodies:
            o = em.createSTLExportOptions(b, f'{OUT}/print/{PRINT} - {b.name}.stl'); o.meshRefinement = F.MeshRefinementSettings.MeshRefinementHigh; o.isBinaryFormat = True; o.sendToPrintUtility = False
            if not em.execute(o): raise Exception('Fusion did not write ' + b.name)
        if DISCARD: doc.close(False)
        return res
    vp = app.activeViewport; cam = vp.camera; cam.viewOrientation = adsk.core.ViewOrientations.IsoTopRightViewOrientation; cam.isFitView = True; cam.isSmoothTransition = False; vp.camera = cam; vp.fit()
    for n, o in (('angled', adsk.core.ViewOrientations.IsoTopRightViewOrientation), ('front', adsk.core.ViewOrientations.TopViewOrientation)):
        cam = vp.camera; cam.viewOrientation = o; cam.isFitView = True; cam.isSmoothTransition = False; vp.camera = cam; vp.saveAsImageFile(OUT + '/3d-' + n + '.png', 1200, 800)
    if DISCARD: doc.close(False)
    return res

try: print('RESULT ' + json.dumps(build()))
except Exception as e:
    import traceback; print('FAILED ' + traceback.format_exc())
    for d in MADE: d.close(False)            # only the document this run created
