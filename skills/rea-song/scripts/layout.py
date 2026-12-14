"""Validate stage metadata and place independent sound sources in audience view."""
from itertools import combinations, product
from math import hypot, sqrt

# Instrument family, depth group and preferred lateral order. A mixer's family
# override does not change the geometry, model or playable seat count.
ROLES = {
    'mic': ('vocals', 0, 0),
    'violin': ('strings', 1, -4), 'violin1': ('strings', 1, -4),
    'violin2': ('strings', 1, -2), 'viola': ('strings', 1, 2),
    'cello': ('strings', 1, 4), 'contrabass': ('strings', 2, 6),
    'nylon': ('guitars', 1, -5), 'acoustic': ('guitars', 1, 5),
    'keys': ('keys', 1, -3), 'bass': ('rhythm', 2, 5),
    'flute': ('woodwinds', 2, -4), 'oboe': ('woodwinds', 2, -2),
    'clarinet': ('woodwinds', 2, 0), 'bassoon': ('woodwinds', 2, 2),
    'layer': ('other', 2, 0),
    'horn': ('brass', 3, -3), 'trumpet': ('brass', 3, 0),
    'trombone': ('brass', 3, 3), 'tuba': ('brass', 3, 5),
    'hihat': ('percussion', 4, -4),
    'triangle': ('percussion', 4, -4), 'bassdrum': ('percussion', 4, -2),
    'timpani': ('percussion', 4, 0), 'crash': ('percussion', 4, 2),
    'snare': ('percussion', 4, 4), 'perc': ('percussion', 4, -3),
    'drums': ('rhythm', 4, 0),
}
ICONS = set(ROLES)
FAMILIES = {family for family, _, _ in ROLES.values()}
STRINGS = {'violin': (4, 10), 'violin1': (4, 10), 'violin2': (3, 8),
           'viola': (3, 6), 'cello': (2, 6), 'contrabass': (2, 4)}

# The original six stands stay in place for small scenes, including layers.
RISERS = {
    'left': (-4.94, 1.04, .21), 'right': (4.9, 1.05, .21),
    'front': (0, 2.42, .112), 'back': (0, -4.46, 1.41),
    'rearRight': (4.35, -4.31, 1.10), 'rearLeft': (-4.39, -4.19, 1.08),
}
SEATING = {
    'mic': 'front', 'drums': 'back', 'nylon': 'left', 'acoustic': 'right',
    'perc': 'rearLeft', 'bass': 'right', 'violin': 'left',
    'cello': 'right', 'viola': 'rearLeft', 'clarinet': 'rearRight',
    'trumpet': 'rearRight', 'timpani': 'rearLeft', 'keys': 'left',
}
RADII = {'nylon': 1.44, 'acoustic': 1.44, 'perc': 1.38, 'mic': 1.18,
         'drums': 2.02, 'bass': 1.51, 'trumpet': 1.87, 'timpani': 1.67}


def number(value, low, high, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not low <= value <= high:
        raise ValueError(f'{name} 需要 {low} 到 {high} 之间的数值')
    return float(value)


def prepare(sources):
    """Return public track data in input order. Never serialize input paths."""
    if not isinstance(sources, list) or not 2 <= len(sources) <= 30:
        raise ValueError('支持 2 至 30 条独立声部')
    tracks = []
    count = len(sources)
    ensemble = count > 6
    for source in sources:
        if not isinstance(source, dict) or not isinstance(source.get('name'), str) or not source['name'].strip():
            raise ValueError('缺少声部名称')
        icon = source.get('icon', 'layer')
        if not isinstance(icon, str) or icon not in ICONS:
            raise ValueError(f'未知乐器 {icon}，通用声层请用 layer')
        default = ROLES[icon][0]
        family = source.get('family', default)
        if not isinstance(family, str) or family not in FAMILIES:
            raise ValueError(f'未知混音分组 family {family}')
        ensemble |= 'seats' in source or (icon != 'layer' and icon not in SEATING)
        limit = 12 if icon in STRINGS else 2 if default in ('woodwinds', 'brass') else 1
        seats = 1
        if count > 6 and icon in STRINGS:
            seats = STRINGS[icon][int(count >= 13)]
        elif count >= 13 and limit == 2:
            seats = 2
        seats = source.get('seats', seats)
        if type(seats) is not int or not 1 <= seats <= limit:
            raise ValueError(f'{icon} 的 seats 需要 1 到 {limit} 之间的整数')
        track = dict(name=source['name'].strip(), icon=icon, family=family, seats=seats)
        if ('x' in source) != ('z' in source):
            raise ValueError('x 和 z 应同时指定')
        for key, low, high in [('x', .04, .96), ('z', .08, .9), ('platform', .08, 2), ('radius', .9, 2.1)]:
            if key in source:
                track[key] = number(source[key], low, high, key)
        tracks.append(track)
    return tracks, ensemble


def _small(tracks):
    available = list(RISERS)
    choices = {}
    for role, slot in SEATING.items():
        for i, t in enumerate(tracks):
            if t['icon'] == role and slot in available:
                choices[i] = slot
                available.remove(slot)
    unassigned = sorted((i for i in range(len(tracks)) if i not in choices),
                        key=lambda i: tracks[i].get('pan', 0))
    vacant = [s for s in ('left', 'right', 'rearLeft', 'rearRight', 'front', 'back') if s in available]
    choices.update(zip(unassigned, sorted(vacant[:len(unassigned)], key=lambda s: RISERS[s][0])))
    return [RISERS[choices[i]] for i in range(len(tracks))]


def _rows(tracks, rows):
    """Balance the rows, preferring breaks between depth groups."""
    def lateral(i):
        t = tracks[i]
        return (ROLES[t['icon']][2], t.get('pan', 0), t['icon'], t['name'])
    depth = [ROLES[t['icon']][1] for t in tracks]
    order = sorted(range(len(tracks)), key=lambda i: (depth[i], lateral(i)))
    best = float('inf')
    for prefix in product(range(1, 7), repeat=rows-1):
        remaining = len(order) - sum(prefix)
        if not 1 <= remaining <= 6:
            continue
        sizes = prefix + (remaining,)
        score = sum(k*k for k in sizes)
        offset = 0
        for k in prefix:
            offset += k
            if depth[order[offset-1]] == depth[order[offset]]:
                score += 5
        if depth[order[0]] == 0 and sizes[0] % 2 == 0:
            score += 4
        if score < best:
            best, lengths = score, sizes

    # Depth, height in metres. Leave a walkway around the outer stands.
    front, rear, high = {1: (1.1, 1.1, .17), 2: (2.3, -3.4, 1.18),
                         3: (2.75, -5.3, 1.64), 4: (3.04, -6.18, 1.95),
                         5: (4.62, -6.18, 1.95)}[rows]
    targets = [None] * len(order)
    for j, size in enumerate(lengths):
        row, order = sorted(order[:size], key=lateral), order[size:]
        for role in ('drums', 'mic'):
            lead = next((i for i in row if tracks[i]['icon'] == role), None)
            if lead is not None:
                row.remove(lead)
                row.insert(size//2, lead)
        span = (0, 0, 2.7, 4.45, 5.52, 6.39, 6.55)[size]
        t = j / max(1, rows-1)
        for col, i in enumerate(row):
            x = span * (2*col/max(1, size-1)-1)
            targets[i] = (x, front+(rear-front)*t, .17+(high-.17)*t)
    return targets


def _fit(targets, minimum, fixed, gap, compact=False):
    """Try the preferred spot, then adjacent free intervals on each riser."""
    placed = dict(fixed)
    levels = {z: h for _, z, h in targets}
    # A pin between two crowded rows can strand narrow gaps on both sides.
    # If nearest-first placement fails, pack left to right at the same clearance.
    def priority(i):
        x, z, _ = targets[i]
        return -minimum[i], -z, 0 if compact else abs(x), x

    pending = sorted((i for i in range(len(targets)) if i not in fixed), key=priority)
    for i in pending:
        x, z, h = targets[i]
        if compact:
            x = -6.6

        def fits(u, v):
            return all(hypot(u-a, v-b) >= minimum[i]+minimum[k]+gap-1e-9
                       for k, (a, b, _) in placed.items())

        if fits(x, z) and sum(abs(z-b) < 1e-6 for _, b, _ in placed.values()) < 6:
            placed[i] = (x, z, h)
            continue
        choices = []
        for v, height in levels.items():
            if sum(abs(v-b) < 1e-6 for _, b, _ in placed.values()) >= 6:
                continue
            candidates = [x]
            # A nearest feasible point is the requested x or a circle boundary.
            for k, (a, b, _) in placed.items():
                squared = (minimum[k]+minimum[i]+gap)**2 - (v-b)**2
                if squared > 0:
                    dx = sqrt(squared)
                    candidates.extend((a-dx, a+dx))
            for u in candidates:
                if abs(u) <= 6.6 and fits(u, v):
                    choices.append((hypot(x-u, (z-v)*(10 if compact else 1.3)), u, v, height))
        if not choices:
            return None
        placed[i] = min(choices)[1:]
    return placed


def position(tracks, ensemble=None):
    """Pin manual centres. Only unspecified radii may shrink to free a path."""
    count = len(tracks)
    if ensemble is None:
        normalized, ensemble = prepare(tracks)
        for track, data in zip(tracks, normalized):
            track.update(data)
    rows = next(i for i, limit in enumerate((3, 6, 12, 22, 30), 1) if count <= limit)
    if rows == 1 and any(t['icon'] == 'mic' for t in tracks):
        rows = 2
    targets = _rows(tracks, rows) if ensemble else _small(tracks)
    minimum = [t.get('radius', .9) for t in tracks]
    fixed = {i: (18*(t['x']-.5), 24*(t['z']-.36), targets[i][2])
             for i, t in enumerate(tracks) if 'x' in t}
    for i, j in combinations(fixed, 2):
        if hypot(fixed[i][0]-fixed[j][0], fixed[i][1]-fixed[j][1]) < minimum[i]+minimum[j]-1e-9:
            raise ValueError(f"舞台重叠，请调整 x、z 或 radius：{tracks[i]['name']} / {tracks[j]['name']}")
    walkway = .54 if ensemble else .41
    for gap, compact in product((walkway, .41, .3, .17, .001), (False, True)):
        placed = _fit(targets, minimum, fixed, gap, compact)
        if placed is not None:
            break
    if placed is None:
        raise ValueError('舞台空间不足，请调整手动站位或 radius')

    # Give both neighbours half the spare space, plus any share the other
    # stand does not need. Explicit radii have zero growth budget.
    desired = [t.get('radius', RADII.get(t['icon'], 1.70)) for t in tracks]
    radii = desired.copy()
    for i, j in combinations(range(count), 2):
        distance = hypot(placed[i][0]-placed[j][0], placed[i][1]-placed[j][1])
        spare = max(0, distance-minimum[i]-minimum[j]-walkway)
        for a, b in ((i, j), (j, i)):
            growth = max(spare/2, spare-(desired[b]-minimum[b]))
            radii[a] = min(radii[a], minimum[a]+growth)
    for i, t in enumerate(tracks):
        x, z, height = placed[i]
        t.setdefault('x', .5+x/18)
        t.setdefault('z', .36+z/24)
        t.setdefault('platform', height)
        t['radius'] = radii[i]
