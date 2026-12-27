/**
 * Pendulum constraints for the candy, Verlet motion for detached rope pieces.
 */
const GamePerf = (() => {
  const ROPE_SEGMENT_DENSITY = 1.5;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const isLowEnd = isTouch && (cores <= 4 || mem < 4);
  const isVeryLowEnd = isTouch && (cores <= 2 || mem <= 2);

  function getDprCap() {
    if (!isTouch) return 2;
    if (isVeryLowEnd) return 1;
    if (isLowEnd) return 1.25;
    return 1.5;
  }

  function getRopeQuality(w, h) {
    const area = w * h;
    if (isTouch) {
      if (isVeryLowEnd) {
        return { segmentMul: 0.82, iterations: area <= 400000 ? 3 : 4 };
      }
      if (isLowEnd) {
        return { segmentMul: 0.92, iterations: area <= 450000 ? 4 : 5 };
      }
      if (area <= 500000) return { segmentMul: 1.0, iterations: 5 };
      return { segmentMul: 1.08, iterations: 5 };
    }
    if (area <= 350000) return { segmentMul: 1.2, iterations: 6 };
    if (area <= 700000) return { segmentMul: 1.35, iterations: 7 };
    return { segmentMul: 1.5, iterations: 8 };
  }

  function maxRopeSegments() {
    if (isVeryLowEnd) return 21;
    if (isLowEnd) return 26;
    if (isTouch) return 30;
    return 39;
  }

  function cutMoveThresholdSq() {
    if (isVeryLowEnd) return 36;
    if (isLowEnd) return 25;
    return 16;
  }

  return {
    ROPE_SEGMENT_DENSITY,
    isTouch,
    isLowEnd,
    isVeryLowEnd,
    getDprCap,
    getRopeQuality,
    maxRopeSegments,
    cutMoveThresholdSq
  };
})();

const Physics = (() => {
  const GRAVITY = 1100;
  const ROPE_DAMPING = 0.992;
  const SWING_DRAG = 0.13;
  // Spring and damping coefficients per unit mass (s^-2 and s^-1).
  const ROPE_STIFFNESS = 1000;
  const ROPE_DAMPING_RATE = 26;
  const ROPE_SLACK = 1.2;
  const CANDY_RADIUS_NORM = 0.035;
  const PAD_RESTITUTION = 0.72;
  const PAD_TANGENT_GAIN = 1.04;
  const OBSTACLE_ROLL_DRAG = 0.09;
  const OBSTACLE_ICE_DRAG = 0.012;
  const OBSTACLE_STONE_DRAG = 0.16;
  const BUBBLE_RISE_SPEED = -46;
  const CUT_ROPE_FADE_DELAY = 0.5;
  const CUT_ROPE_FADE_DURATION = 0.4;
  const CUT_FRAGMENT_SWAY_KICK = 2.8;

  function getRopeQuality(w, h) {
    return GamePerf.getRopeQuality(w, h);
  }

  function dist(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * 각 별의 초기 접촉 상태를 기록합니다.
   * - wasCandyTouching: 레벨 시작 시 사탕과 겹쳐 있는가
   * - allowCollectEffect: 이펙트 발생을 허용할 것인가
   */
  function initializeStarCollisionState(world) {
    if (!world || !world.stars || !world.candy) return;
    
    for (const star of world.stars) {
      // 시작 시 사탕과 별의 충돌 거리 계산
      const distance = dist(world.candy.x, world.candy.y, star.x, star.y);
      const collisionThreshold = world.candy.radius + star.radius;
      const isTouching = distance < collisionThreshold;
      
      // 상태 설정
      star.wasCandyTouching = isTouching;
      star.allowCollectEffect = !isTouching; // 시작할 때 안 겹쳐있어야 수집 허용
    }
  }

  function lineIntersect(x1, y1, x2, y2, x3, y3, x4, y4) {
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(denom) < 1e-10) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1), t, u };
    }
    return null;
  }

  function getCandyHook(candy) {
    return { x: candy.x, y: candy.y - candy.radius * 0.35 };
  }

  function isCandyOutOfWorld(candy, w, h) {
    const r = candy.radius;
    return (
      candy.x + r < 0 ||
      candy.x - r > w ||
      candy.y + r < 0 ||
      candy.y - r > h
    );
  }

  class RopePoint {
    constructor(x, y, pinned = false) {
      this.x = x;
      this.y = y;
      this.oldX = x;
      this.oldY = y;
      this.pinned = pinned;
    }

    update(dt, gravity) {
      if (this.pinned) return;
      const vx = (this.x - this.oldX) * ROPE_DAMPING;
      const vy = (this.y - this.oldY) * ROPE_DAMPING;
      this.oldX = this.x;
      this.oldY = this.y;
      this.x += vx;
      this.y += vy + gravity * dt * dt;
    }
  }

  class Rope {
    constructor(id, points, segmentLength) {
      this.id = id;
      this.points = points;
      this.segmentLength = segmentLength;
      this.length = segmentLength * (points.length - 1);
      this.active = true;
      this.attachedToCandy = false;
      this.fadeStartTime = null;
      this.fadeDelay = CUT_ROPE_FADE_DELAY;
      this.fadeDuration = CUT_ROPE_FADE_DURATION;
    }

    getSegments() {
      const segs = [];
      for (let i = 0; i < this.points.length - 1; i++) {
        segs.push({
          ropeId: this.id,
          index: i,
          p1: this.points[i],
          p2: this.points[i + 1]
        });
      }
      return segs;
    }

    constrainSegments() {
      const maxLen = this.segmentLength;
      for (let i = 0; i < this.points.length - 1; i++) {
        const p1 = this.points[i];
        const p2 = this.points[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
        if (d <= maxLen) continue;
        const diff = (d - maxLen) / d;
        const offsetX = dx * diff * 0.5;
        const offsetY = dy * diff * 0.5;
        if (!p1.pinned) {
          p1.x += offsetX;
          p1.y += offsetY;
        }
        if (!p2.pinned) {
          p2.x -= offsetX;
          p2.y -= offsetY;
        }
      }
    }

    isAnchored() {
      return this.active && this.points.length > 0 && this.points[0].pinned;
    }
  }

  class Candy {
    constructor(x, y, radius) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.radius = radius;
      this.attachedRopes = [];
      this.inBubble = false;
      this.bubbleTimer = 0;
      this.collected = false;
      this.destroyed = false;
      this.falling = false;
      this.angle = 0;
      this.spin = 0;
    }

    syncSpinFromMotion() {
      this.spin = this.vx / this.radius;
    }

    stepRotation(dt) {
      this.angle += this.spin * dt;
    }

    updateHanging(dt, gravity) {
      // Velocity is always in pixels per second, even on the frame of a cut.
      const drag = Math.exp(-SWING_DRAG * dt);
      this.vx *= drag;
      this.vy = this.vy * drag + gravity * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // A short elastic catch spreads the force of a suddenly taut string
      // over several ticks. Tension only pulls, never pushes the hook.
      for (const rope of this.attachedRopes) {
        const pin = rope.points[0];
        const dx = this.x - pin.x;
        const dy = this.y - this.radius * 0.35 - pin.y;
        const d = Math.hypot(dx, dy);
        const extension = d - rope.length;
        if (extension <= 0) continue;
        const outward = (this.vx * dx + this.vy * dy) / d;
        // Implicit spring step. No stored impulse is applied on release.
        const pull = ROPE_STIFFNESS * extension + ROPE_DAMPING_RATE * outward;
        const impulse = Math.max(0, pull * dt /
          (1 + dt * (ROPE_DAMPING_RATE + ROPE_STIFFNESS * dt)));
        this.vx -= dx / d * impulse;
        this.vy -= dy / d * impulse;
        this.x -= dx / d * impulse * dt;
        this.y -= dy / d * impulse * dt;
      }
      this.spin += (this.vx / this.radius - this.spin) * Math.min(1, 8 * dt);
      this.stepRotation(dt);
    }

    updateFalling(dt, gravity, w, h) {
      this.prevX = this.x;
      this.prevY = this.y;
      if (this.inBubble) {
        this.vy += (BUBBLE_RISE_SPEED - this.vy) * Math.min(1, 2.2 * dt);
        this.vx *= 0.97;
        this.vx += (this.bubbleDrift || 0) * dt;
      } else {
        this.vy += gravity * dt;
      }
      this.vx *= 0.999;
      this.vy *= 0.999;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      const targetSpin = this.vx / this.radius;
      this.spin += (targetSpin - this.spin) * Math.min(1, 10 * dt);
      this.stepRotation(dt);
    }
  }

  class Star {
    constructor(x, y, radius) {
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.collected = false;
      this.angle = Math.random() * Math.PI * 2;
    }

    update(dt) {
      if (!this.collected) {
        this.angle += dt * (GamePerf.isVeryLowEnd ? 1.3 : 2);
      }
    }
  }

  class Obstacle {
    constructor(x, y, w, h, type, move) {
      this.baseX = x;
      this.baseY = y;
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.type = type || 'wood';
      this.move = move || null;
    }
  }

  class WindZone {
    constructor(x, y, w, h, dir, strength) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.forceX = (dir >= 0 ? 1 : -1) * (strength || 320);
    }
  }

  class BubbleZone {
    constructor(x, y, radius, drift) {
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.drift = drift || 0;
      this.popped = false;
    }
  }

  function circleRectOverlap(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function lineIntersectsCircle(x1, y1, x2, y2, cx, cy, radius) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const nearX = x1 + t * dx;
    const nearY = y1 + t * dy;
    const distSq = (cx - nearX) * (cx - nearX) + (cy - nearY) * (cy - nearY);
    return distSq < radius * radius;
  }

  function updateMovingObstacles(obstacles, time) {
    obstacles.forEach((obs) => {
      if (!obs.move) return;
      const prevX = obs.x;
      obs.x = obs.baseX + Math.sin(time * obs.move.speed + obs.move.phase) * obs.move.range;
      obs.stepX = obs.x - prevX;
    });
  }

  function rollDragForType(type) {
    if (type === 'ice') return OBSTACLE_ICE_DRAG;
    if (type === 'stone') return OBSTACLE_STONE_DRAG;
    return OBSTACLE_ROLL_DRAG;
  }

  function buildRopePoints(startX, startY, endX, endY, segments, slack) {
    const length = dist(startX, startY, endX, endY) * slack;
    const points = Array.from({ length: segments + 1 },
      (_, i) => new RopePoint(startX, startY, i === 0));
    return { points, segLen: length / segments };
  }

  function isCandyAttached(world) {
    return !world.candy.inBubble && world.candy.attachedRopes.length > 0;
  }

  // Solve the hanging chain (catenary) by arc length. Both hit testing
  // and drawing use these points, but they never drive the candy.
  function shapeRopes(candy, initial = false) {
    const hook = getCandyHook(candy);
    for (const rope of candy.attachedRopes) {
      const { points, length } = rope;
      const pin = points[0];
      const dx = hook.x - pin.x;
      const dy = hook.y - pin.y;
      const span = Math.abs(dx);
      const slack = length * length - dx * dx - dy * dy > 0.01;
      let a, origin, offset, height;
      if (slack && span > 0.1) {
        // sinh(z) / z increases monotonically. Bisection stays stable
        // even for an almost vertical line or a barely slack string.
        const ratio = Math.sqrt(length * length - dy * dy) / span;
        let low = 0, high = 18;
        for (let k = 0; k < 16; k++) {
          const z = (low + high) / 2;
          if (Math.sinh(z) < ratio * z) low = z;
          else high = z;
        }
        a = span / (2 * high);
        origin = -(length + dy / Math.tanh(high)) / 2;
        offset = Math.asinh(origin / a);
        height = Math.hypot(a, origin);
      }
      const n = points.length - 1;
      for (let i = 1; i <= n; i++) {
        const p = points[i];
        const t = i / n;
        let x = pin.x + dx * t, y = pin.y + dy * t;
        if (slack && i < n) {
          if (span > 0.1) {
            const s = origin + t * length;
            x = pin.x + Math.sign(dx) * a * (Math.asinh(s / a) - offset);
            y = pin.y + height - Math.hypot(a, s);
          } else {
            y = pin.y + Math.min(t * length, dy + (1 - t) * length);
          }
        }
        p.oldX = initial ? x : p.x;
        p.oldY = initial ? y : p.y;
        p.x = x;
        p.y = y;
      }
    }
  }

  function stepFragments(world, dt) {
    for (const rope of world.ropes) {
      if (!rope.active || rope.attachedToCandy) continue;
      for (const p of rope.points) p.update(dt, GRAVITY);
      for (let i = 0; i < world.quality.iterations; i++) rope.constrainSegments();
    }
  }

  // Keep the authored rope lengths. Release from a real turning point,
  // with zero launch velocity. Gravity alone supplies the opening swing.
  function startSwing(world, level) {
    const { candy, w } = world;
    const aim = level.omNom.x - level.candy.x;
    const dir = Math.sign(aim) || (level.id % 2 === 0 ? 1 : -1);
    const sideShot = Math.abs(aim) > 0.2 && candy.attachedRopes.length === 1;
    const offset = level.startOffset ?? -dir * (sideShot ? 0.16 : 0.068);
    if (!candy.attachedRopes.length) return;

    // The hook must lie inside every anchor's reach, including low
    // side anchors. Reduce the displacement on narrower aspect ratios.
    for (let shift = offset * w; Math.abs(shift) > 0.5; shift *= 0.85) {
      const x = candy.x + shift;
      let top = candy.radius, bottom = world.h - 2 * candy.radius;
      for (const rope of candy.attachedRopes) {
        const pin = rope.points[0];
        const dx = x - pin.x;
        const reachSq = rope.length * rope.length - dx * dx;
        if (reachSq < 0) {
          bottom = -1;
          break;
        }
        const reach = Math.sqrt(reachSq);
        top = Math.max(top, pin.y - reach);
        bottom = Math.min(bottom, pin.y + reach);
      }
      if (top > bottom || x < candy.radius || x > w - candy.radius) continue;
      candy.x = x;
      candy.y = bottom + candy.radius * 0.35;
      break;
    }
    shapeRopes(candy, true);
  }

  function destroyCandyRopeSegments(world) {
    const hook = getCandyHook(world.candy);
    const nearCandy = (p) =>
      dist(p.x, p.y, hook.x, hook.y) < world.candy.radius * 2 ||
      dist(p.x, p.y, world.candy.x, world.candy.y) < world.candy.radius * 2.5;

    world.ropes.forEach((rope) => {
      if (!rope.active) return;

      const tailNear = nearCandy(rope.points[rope.points.length - 1]);
      const linkedToCandy = rope.attachedToCandy || tailNear;

      if (!linkedToCandy) return;

      if (!rope.isAnchored()) {
        rope.active = false;
        rope.attachedToCandy = false;
        return;
      }

      while (rope.points.length > 2 && nearCandy(rope.points[rope.points.length - 1])) {
        rope.points.pop();
      }

      rope.attachedToCandy = false;

      if (rope.points.length < 2) {
        rope.active = false;
      }
    });

    world.candy.attachedRopes = [];
  }

  function snapApart(upperTip, lowerTip, hitPoint) {
    if (!upperTip || upperTip.pinned || !lowerTip) return;
    const push = 4;
    if (hitPoint) {
      upperTip.x = hitPoint.x - push * 0.5;
      upperTip.y = hitPoint.y;
      lowerTip.x = hitPoint.x + push * 0.5;
      lowerTip.y = hitPoint.y + 1;
    } else {
      const dx = lowerTip.x - upperTip.x;
      const dy = lowerTip.y - upperTip.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      upperTip.x -= (dx / len) * push;
      upperTip.y -= (dy / len) * push;
      lowerTip.x += (dx / len) * push;
      lowerTip.y += (dy / len) * push;
    }
    upperTip.oldX = upperTip.x;
    upperTip.oldY = upperTip.y;
    lowerTip.oldX = lowerTip.x;
    lowerTip.oldY = lowerTip.y;
  }

  function splitRopeAt(world, rope, segmentIndex, hitPoint) {
    if (!rope.active || !rope.attachedToCandy) return false;

    // Sever the link unconditionally, including hits right beside the hook.
    rope.attachedToCandy = false;
    rope.fadeStartTime = world.time;
    const attached = world.candy.attachedRopes;
    const index = attached.indexOf(rope);
    if (index !== -1) attached.splice(index, 1);
    const upperPoints = rope.points.slice(0, segmentIndex + 1);
    const lowerPoints = rope.points.slice(segmentIndex + 1);

    if (upperPoints.length >= 2) {
      rope.points = upperPoints;
    } else {
      rope.active = false;
      rope.attachedToCandy = false;
      if (upperPoints.length === 1) rope.points = upperPoints;
    }

    if (lowerPoints.length >= 2) {
      const segDx = lowerPoints[1].x - lowerPoints[0].x;
      const dir = segDx >= 0 ? 1 : -1;
      const lastIndex = Math.max(1, lowerPoints.length - 1);
      lowerPoints.forEach((p, i) => {
        if (p.pinned) return;
        const falloff = 1 - (i / lastIndex);
        const kick = CUT_FRAGMENT_SWAY_KICK * falloff * dir;
        p.oldX = p.x - kick;
        p.oldY = p.y - 0.8 * falloff;
      });

      const frag = new Rope(world.nextRopeId++, lowerPoints, rope.segmentLength);
      frag.attachedToCandy = false;
      frag.fadeStartTime = world.time || 0;
      frag.fadeDelay = CUT_ROPE_FADE_DELAY;
      frag.fadeDuration = CUT_ROPE_FADE_DURATION;
      world.ropes.push(frag);
      snapApart(
        upperPoints.length ? upperPoints[upperPoints.length - 1] : null,
        lowerPoints[0],
        hitPoint
      );
    }

    return true;
  }

  function createWorld(level, w, h) {
    const fixedBoard = Boolean(level.fixedBoard);
    const quality = fixedBoard ? { segmentMul: 1, iterations: 5 } : getRopeQuality(w, h);
    const minDim = Math.min(w, h);
    const candyRadius = CANDY_RADIUS_NORM * minDim;
    const candy = new Candy(level.candy.x * w, level.candy.y * h, candyRadius);
    const anchors = level.anchors.map((a) => ({ x: a.x * w, y: a.y * h }));
    const ropes = [];
    let ropeId = 0;
    
    // 별 획득 이펙트 상태를 위한 새 배열
    const effects = [];

    level.ropes.forEach((ropeDef) => {
      const anchor = anchors[ropeDef.anchorIndex];
      const baseSegments = ropeDef.segments || 12;
      const minSegments = Math.round(10 * GamePerf.ROPE_SEGMENT_DENSITY);
      const desiredSegments = Math.round(baseSegments * quality.segmentMul * GamePerf.ROPE_SEGMENT_DENSITY);
      const segments = Math.min(
        (fixedBoard ? 30 : GamePerf.maxRopeSegments()),
        Math.max(minSegments, desiredSegments)
      );
      const hook = getCandyHook(candy);
      const { points, segLen } = buildRopePoints(
        anchor.x, anchor.y, hook.x, hook.y, segments, ropeDef.slack ?? ROPE_SLACK
      );
      const rope = new Rope(ropeId++, points, segLen);
      rope.attachedToCandy = true;
      ropes.push(rope);
      candy.attachedRopes.push(rope);
    });

    const world = {
      candy,
      ropes,
      anchors,
      w,
      h,
      quality,
      fixedBoard,
      nextRopeId: ropeId,
      omNom: {
        x: level.omNom.x * w,
        y: level.omNom.y * h,
        radius: 0.07 * minDim,
        mouthOpen: 0,
        faceDir: candy.x >= level.omNom.x * w ? 1 : -1,
        excited: 0,
        blink: 0,
        blinkTimer: 2.5 + Math.random() * 2
      },
      obstacles: (level.obstacles || []).map((o) => {
        const px = o.x * w - (o.w * w) / 2;
        const py = o.y * h - (o.h * h) / 2;
        const move = o.move ? {
          range: (o.move.range || 0.08) * w,
          speed: o.move.speed || 1.2,
          phase: o.move.phase ?? (o.x + o.y) * 10
        } : null;
        const obstacle = new Obstacle(px, py, o.w * w, o.h * h, o.type, move);
        obstacle.angle = o.angle || 0;
        return obstacle;
      }),
      winds: (level.winds || []).map((wind) => new WindZone(
        wind.x * w - (wind.w * w) / 2,
        wind.y * h - (wind.h * h) / 2,
        wind.w * w,
        wind.h * h,
        wind.dir ?? 1,
        wind.strength
      )),
      bubbles: (level.bubbles || []).map((b) =>
        new BubbleZone(b.x * w, b.y * h, (b.radius || 0.06) * minDim, (b.drift || 0) * w)
      )
    };

    world.stars = (level.stars || []).map((s) =>
      new Star(s.x * w, s.y * h, 0.032 * minDim)
    );
    world.time = 0;
    world.effects = effects;
    world.collectedStarsThisFrame = [];
    world.justStartedLevel = true;

    startSwing(world, level);

    // 레벨 초기화 완료 후 각 별의 초기 상태 기록
    initializeStarCollisionState(world);
    
    return world;
  }

  function updateCutRopeFade(world) {
    const now = world.time || 0;
    world.ropes.forEach((rope) => {
      if (!rope.active || rope.fadeStartTime === null) return;
      const delay = rope.fadeDelay || 0;
      const duration = rope.fadeDuration || CUT_ROPE_FADE_DURATION;
      if (now - rope.fadeStartTime >= delay + duration) {
        rope.active = false;
        rope.attachedToCandy = false;
      }
    });
  }

  // Sweep the center against a pad expanded by the candy radius. The
  // straight faces meet quarter circles at the four corners.
  function padContact(x, y, dx, dy, w, h, r) {
    if (Math.max(x, x + dx) < -r || Math.min(x, x + dx) > w + r ||
        Math.max(y, y + dy) < -r || Math.min(y, y + dy) > h + r) return null;

    // Project the end of the step back onto the first contact plane.
    // Keep the tangential travel so clean hits follow the original arc.
    function contact(nx, ny) {
      const px = nx > 0 ? w : 0;
      const py = ny > 0 ? h : 0;
      const clearance = (x + dx - px) * nx + (y + dy - py) * ny;
      return { nx, ny, push: Math.max(0, r - clearance) };
    }

    // Recover from an overlap without reversing a candy already leaving.
    const ox = x - Math.max(0, Math.min(x, w));
    const oy = y - Math.max(0, Math.min(y, h));
    const d = Math.hypot(ox, oy);
    if (d < r) {
      if (d > 1e-7) return contact(ox / d, oy / d);
      const edge = Math.min(x, w - x, y, h - y);
      if (edge === y) return contact(0, -1);
      if (edge === h - y) return contact(0, 1);
      return contact(edge === x ? -1 : 1, 0);
    }

    if (dy) {
      const t = ((dy > 0 ? -r : h + r) - y) / dy;
      const hitX = x + dx * t;
      if (t >= 0 && t <= 1 && hitX >= 0 && hitX <= w)
        return contact(0, -Math.sign(dy));
    }
    if (dx) {
      const t = ((dx > 0 ? -r : w + r) - x) / dx;
      const hitY = y + dy * t;
      if (t >= 0 && t <= 1 && hitY >= 0 && hitY <= h)
        return contact(-Math.sign(dx), 0);
    }

    const travelSq = dx * dx + dy * dy;
    if (!travelSq) return null;
    for (const cx of [0, w]) {
      for (const cy of [0, h]) {
        const px = x - cx, py = y - cy;
        const dot = px * dx + py * dy;
        const disc = dot * dot - travelSq * (px * px + py * py - r * r);
        if (dot >= 0 || disc <= 0) continue;
        const t = (-dot - Math.sqrt(disc)) / travelSq;
        if (t < 0 || t > 1) continue;
        const nx = (px + t * dx) / r, ny = (py + t * dy) / r;
        if ((cx ? nx < 0 : nx > 0) || (cy ? ny < 0 : ny > 0)) continue;
        return contact(nx, ny);
      }
    }
    return null;
  }

  function resolveCushion(candy, pad, dt) {
    const cos = Math.cos(pad.angle || 0), sin = Math.sin(pad.angle || 0);
    const shift = pad.stepX || 0;
    const x = candy.prevX + shift - (pad.x + pad.w / 2);
    const y = candy.prevY - (pad.y + pad.h / 2);
    const dx = candy.x - candy.prevX - shift, dy = candy.y - candy.prevY;
    const hit = padContact(
      x * cos + y * sin + pad.w / 2, y * cos - x * sin + pad.h / 2,
      dx * cos + dy * sin, dy * cos - dx * sin, pad.w, pad.h, candy.radius
    );
    if (!hit) return;
    const nx = hit.nx * cos - hit.ny * sin, ny = hit.nx * sin + hit.ny * cos;
    candy.x += nx * hit.push;
    candy.y += ny * hit.push;

    const padSpeed = dt > 0 ? shift / dt : 0;
    const vx = candy.vx - padSpeed, vy = candy.vy;
    const incoming = -(vx * nx + vy * ny);
    if (incoming <= 0) return;

    // Keep the original face response, but let a corner redirect the
    // rebound along the actual contact normal. Even a soft landing hops.
    const top = hit.ny === -1;
    const minHop = Math.sqrt(2 * GRAVITY * candy.radius);
    const rebound = Math.max(incoming * PAD_RESTITUTION, minHop);
    let tangent = (vy * nx - vx * ny) * (top ? PAD_TANGENT_GAIN : 1);
    const drift = minHop * 0.35;
    if (top && rebound === minHop && Math.abs(tangent) < drift) {
      // Let weak landings drift downhill or toward the nearer end on
      // flat pads to avoid repeating a small hop in the same place.
      const side = x * cos + y * sin;
      tangent = Math.sign(sin || side || tangent || 1) * drift;
    }
    candy.vx = padSpeed + nx * rebound - ny * tangent;
    candy.vy = ny * rebound + nx * tangent;
    candy.syncSpinFromMotion();
  }

  function resolveCandyObstacle(candy, obstacle, dt) {
    if (obstacle.type === 'bounce' && candy.falling) {
      resolveCushion(candy, obstacle, dt);
      return;
    }
    if (!obstacle.angle) {
      resolveCircleRect(candy, obstacle);
      return;
    }
    const cx = obstacle.x + obstacle.w / 2;
    const cy = obstacle.y + obstacle.h / 2;
    const cos = Math.cos(obstacle.angle);
    const sin = Math.sin(obstacle.angle);
    const x = candy.x - cx;
    const y = candy.y - cy;
    const vx = candy.vx;
    const vy = candy.vy;
    candy.x = cx + x * cos + y * sin;
    candy.y = cy - x * sin + y * cos;
    candy.vx = vx * cos + vy * sin;
    candy.vy = -vx * sin + vy * cos;
    if (!circleRectOverlap(candy.x, candy.y, candy.radius, obstacle)) {
      candy.x = x + cx;
      candy.y = y + cy;
      candy.vx = vx;
      candy.vy = vy;
      return;
    }
    resolveCircleRect(candy, obstacle);
    const localX = candy.x - cx;
    const localY = candy.y - cy;
    const localVX = candy.vx;
    const localVY = candy.vy;
    candy.x = cx + localX * cos - localY * sin;
    candy.y = cy + localX * sin + localY * cos;
    candy.vx = localVX * cos - localVY * sin;
    candy.vy = localVX * sin + localVY * cos;
    if (candy.vx !== vx || candy.vy !== vy) candy.syncSpinFromMotion();
  }

  function resolveCircleRect(circle, rect) {
    const r = circle.radius;
    const supportLeft = rect.x + r;
    const supportRight = rect.x + rect.w - r;
    const topY = rect.y;
    const onTopFace = circle.x >= supportLeft && circle.x <= supportRight;

    if (circle.falling && onTopFace && circle.vy >= -30) {
      const bottom = circle.y + r;
      if (bottom > topY && bottom < topY + r * 1.5) {
        circle.y = topY - r;
        if (circle.vy > 45) {
          circle.vy *= 0.52;
          circle.vx *= 0.96;
        } else if (circle.vy > 0) {
          circle.vy = 0;
        }
        circle.syncSpinFromMotion();
        return;
      }
    }

    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const dSq = dx * dx + dy * dy;
    if (dSq >= r * r || dSq < 1e-10) return;

    const d = Math.sqrt(dSq);
    const overlap = r - d;
    circle.x += (dx / d) * overlap;
    circle.y += (dy / d) * overlap;

    if (!circle.falling) return;

    const hitTop = Math.abs(closestY - topY) < 1 && dy <= 0;
    if (hitTop && onTopFace) {
      circle.y = topY - r;
      if (circle.vy > 0) circle.vy = 0;
    } else if (hitTop) {
      circle.vy *= 0.15;
    } else if (circle.y + r > topY + 4) {
      circle.vx *= 0.82;
      if (circle.vy > 0) circle.vy *= 0.88;
      else circle.vy *= -0.15;
    } else {
      circle.vx *= 0.5;
      circle.vy *= -0.3;
    }
    circle.syncSpinFromMotion();
  }

  function updateCandySurfaceRoll(candy, obstacles, h, dt) {
    if (!candy.falling) return;
    const r = candy.radius;
    let rolling = false;

    for (const obs of obstacles) {
      if (obs.angle || obs.type === 'bounce') continue;
      const supportLeft = obs.x + r;
      const supportRight = obs.x + obs.w - r;
      const topY = obs.y;
      const bottom = candy.y + r;
      const onTop =
        candy.x >= supportLeft &&
        candy.x <= supportRight &&
        bottom >= topY - 4 &&
        bottom <= topY + 6 &&
        candy.vy >= -35;

      if (!onTop) continue;

      rolling = true;
      candy.y = topY - r;

      const distLeft = candy.x - supportLeft;
      const distRight = supportRight - candy.x;
      const tipZone = r * 0.35;
      if (distRight < tipZone && candy.vx > 0) {
        candy.vy += (1 - distRight / tipZone) * 320 * dt;
      } else if (distLeft < tipZone && candy.vx < 0) {
        candy.vy += (1 - distLeft / tipZone) * 320 * dt;
      } else if (candy.vy > 0) {
        candy.vy = 0;
      }

      candy.vx *= Math.max(0, 1 - rollDragForType(obs.type) * dt);
      if (Math.abs(candy.vx) < 4) candy.vx = 0;
      candy.spin += ((candy.vx / r) - candy.spin) * Math.min(1, 12 * dt);
      candy.stepRotation(dt);
      break;
    }

    if (!rolling) {
      const targetSpin = candy.vx / r;
      candy.spin += (targetSpin - candy.spin) * Math.min(1, 12 * dt);
      candy.stepRotation(dt);
    }
  }

  function resolvePointRect(point, rect) {
    if (point.x >= rect.x && point.x <= rect.x + rect.w &&
        point.y >= rect.y && point.y <= rect.y + rect.h) {
      const dl = point.x - rect.x;
      const dr = rect.x + rect.w - point.x;
      const dt = point.y - rect.y;
      const db = rect.y + rect.h - point.y;
      const min = Math.min(dl, dr, dt, db);
      if (min === dl) point.x = rect.x - 1;
      else if (min === dr) point.x = rect.x + rect.w + 1;
      else if (min === dt) point.y = rect.y - 1;
      else point.y = rect.y + rect.h + 1;
    }
  }

  function startLoseSequence(world, reason) {
    const starsCollected = world.stars.filter((s) => s.collected).length;
    if (world.loseStarted) {
      return { won: false, lost: true, starsCollected };
    }

    world.loseStarted = true;
    world.loseReason = reason;
    const { omNom, candy } = world;

    omNom.sad = true;
    omNom.sadTime = 0;
    omNom.sadAmount = 0;
    omNom.slouch = 0;
    omNom.eating = false;
    omNom.excited = 0;

    const dx = candy.x - omNom.x;
    const dy = candy.y - omNom.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    omNom.lookX = dx / d;
    omNom.lookY = Math.min(0.35, dy / d);
    omNom.faceDir = dx >= 0 ? 1 : -1;

    candy.loseAnim = true;
    candy.loseTime = 0;
    candy.loseVisible = true;
    candy.loseX = candy.x;
    candy.loseY = candy.y;
    candy.shatter = reason === 'spike';
    candy.loseAlpha = 1;

    destroyCandyRopeSegments(world);
    return { won: false, lost: true, starsCollected };
  }

  function updateLoseAnim(world, dt) {
    const { omNom, candy } = world;
    omNom.sadTime = (omNom.sadTime || 0) + dt;
    const st = omNom.sadTime;

    omNom.sadAmount = Math.min(1, st * 1.6);
    omNom.slouch = Math.min(1, Math.max(0, (st - 0.12) * 1.8));

    if (st < 0.25) {
      omNom.mouthOpen = st * 0.35;
    } else {
      omNom.mouthOpen = Math.max(0, 0.35 - (st - 0.25) * 0.4);
    }

    if (!candy.loseAnim) return;

    candy.loseTime = (candy.loseTime || 0) + dt;
    const lt = candy.loseTime;
    const reason = world.loseReason;

    if (reason === 'spike') {
      candy.shatterT = Math.min(1, lt / 0.55);
      candy.loseAlpha = Math.max(0, 1 - candy.shatterT * 1.1);
      candy.loseVisible = candy.loseAlpha > 0.05;
    } else if (reason === 'fall') {
      candy.loseAlpha = Math.max(0, 1 - lt * 2.2);
      candy.loseVisible = candy.loseAlpha > 0.05;
    } else if (reason === 'miss') {
      candy.greyOut = Math.min(0.42, lt * 0.22);
      candy.loseX = candy.x;
      candy.loseY = candy.y;
    }
  }

  function updateEatingAnim(omNom, candy, dt) {
    omNom.eatTime = (omNom.eatTime || 0) + dt;
    const et = omNom.eatTime;
    const r = omNom.radius;
    const mouthX = omNom.x;
    const mouthY = omNom.y + r * 0.26;

    if (et < 0.08) {
      omNom.mouthOpen = 0.15 + (et / 0.08) * 0.85;
    } else if (et < 0.32) {
      omNom.mouthOpen = 1;
    } else if (et < 0.52) {
      omNom.mouthOpen = 1 - ((et - 0.32) / 0.2) * 0.2;
    } else {
      omNom.mouthOpen = 0.42 + 0.52 * Math.abs(Math.sin((et - 0.52) * 7.5));
    }

    omNom.happy = Math.min(1, Math.max(0, (et - 0.38) * 2.8));
    omNom.cheekSquish = et > 0.48 ? 0.12 + 0.1 * Math.abs(Math.sin((et - 0.48) * 7.5)) : 0;

    if (et < 0.52) {
      const t = Math.max(0, Math.min(1, (et - 0.06) / 0.38));
      const ease = 1 - Math.pow(1 - t, 2.8);
      candy.drawX = omNom.biteX + (mouthX - omNom.biteX) * ease;
      candy.drawY = omNom.biteY + (mouthY - omNom.biteY) * ease - Math.sin(t * Math.PI) * r * 0.35;
      candy.drawScale = 1 - ease * 0.7;
      candy.drawAngle = (candy.angle || 0) + t * 2.4;
      candy.eatVisible = candy.drawScale > 0.12;
    } else {
      candy.eatVisible = false;
    }
  }

  function updateOmNomAnim(world, dt) {
    const { omNom, candy } = world;
    if (candy.collected || omNom.sad) return;

    omNom.faceDir = candy.x >= omNom.x ? 1 : -1;

    const dx = candy.x - omNom.x;
    const dy = candy.y - omNom.y;
    const lookDist = Math.sqrt(dx * dx + dy * dy) || 1;
    omNom.lookX = dx / lookDist;
    omNom.lookY = dy / lookDist;

    const reach = omNom.radius * 5;
    const wantsCandy = candy.falling || candy.inBubble;
    const closeEnough = lookDist < reach;
    const targetExcited = wantsCandy && closeEnough ? 1 : 0;
    omNom.excited += (targetExcited - omNom.excited) * Math.min(1, dt * 6);

    omNom.blinkTimer -= dt;
    if (omNom.blinkTimer <= 0) {
      omNom.blink = 1;
      omNom.blinkTimer = 2.8 + Math.random() * 2.5;
    }
    if (omNom.blink > 0) {
      omNom.blink = Math.max(0, omNom.blink - dt * 9);
    }
  }

  function simulatePhysicsDuringLose(world, dt) {
    const gravity = GRAVITY;
    const { candy, ropes, obstacles, w, h } = world;
    const reason = world.loseReason;
    const attached = isCandyAttached(world);

    if (!attached && reason === 'fall') {
      candy.updateFalling(dt, gravity, w, h);
      obstacles.forEach((obs) => resolveCandyObstacle(candy, obs, dt));
      updateCandySurfaceRoll(candy, obstacles, h, dt);
      candy.loseX = candy.x;
      candy.loseY = candy.y;
    }

    stepFragments(world, dt);

    ropes.forEach((rope) => {
      if (!rope.active || rope.attachedToCandy) return;
      rope.points.forEach((p) => {
        if (p.pinned) return;
        obstacles.forEach((obs) => resolvePointRect(p, obs));
      });
    });

    ropes.forEach((rope) => {
      if (!rope.active) return;
      if (rope.points.every((p) => p.y > h + 60)) {
        rope.active = false;
      }
    });
  }

  function updateWorld(world, dt) {
    const { candy, ropes, stars, obstacles, bubbles, winds, omNom, w, h } = world;
    const gravity = GRAVITY;
    const attached = isCandyAttached(world);

    world.time = (world.time || 0) + dt;
    world.collectedStarsThisFrame = [];
    updateCutRopeFade(world);
    updateMovingObstacles(obstacles, world.time);
    updateOmNomAnim(world, dt);

    if (candy.collected) {
      updateEatingAnim(omNom, candy, dt);
      stepFragments(world, dt);
      return { won: true, lost: false,starsCollected: world.stars.filter((s) => s.collected).length };
    }

    if (world.loseStarted) {
      updateLoseAnim(world, dt);
      simulatePhysicsDuringLose(world, dt);
      return { won: false, lost: true, starsCollected: world.stars.filter((s) => s.collected).length };
    }

    stepFragments(world, dt);

    if (attached) {
      candy.updateHanging(dt, gravity);
      shapeRopes(candy);
    } else {
      candy.updateFalling(dt, gravity, w, h);
      if ((candy.falling || candy.inBubble) && !(world.fixedBoard && candy.inBubble)) {
        winds.forEach((wind) => {
          if (
            candy.x > wind.x && candy.x < wind.x + wind.w &&
            candy.y > wind.y && candy.y < wind.y + wind.h
          ) {
            candy.vx += wind.forceX * dt;
          }
        });
      }
    }

    for (const obs of obstacles) {
      if (obs.type === 'spike' && circleRectOverlap(candy.x, candy.y, candy.radius, obs)) {
        return startLoseSequence(world, 'spike');
      }
    }

    // An attached candy can swing beyond the viewport and return on its arc.
    if (!attached && isCandyOutOfWorld(candy, w, h)) {
      return startLoseSequence(world, 'fall');
    }

    world.stars.forEach((star) => {
      star.update(dt);
      const isTouchingCandy = dist(candy.x, candy.y, star.x, star.y) < candy.radius + star.radius;

      if (!isTouchingCandy) {
        star.wasCandyTouching = false;
        return;
      }

      if (star.wasCandyTouching || star.collected) {
        star.wasCandyTouching = true;
        return;
      }

      if (!star.collected) {
        star.collected = true;
        star.wasCandyTouching = true;
        // 레벨 시작 직후 첫 프레임에는 이펙트 생성 안 함
        if (!world.justStartedLevel) {
          world.collectedStarsThisFrame.push({ x: star.x, y: star.y, radius: star.radius });
          world.effects.push({
            type: 'star',
            x: star.x,
            y: star.y,
            radius: star.radius,
            startTime: world.time
          });
        }
      }
    });
    
    // 별 루프 후에 플래그 변경 (다음 프레임부터 이펙트 허용)
    if (world.justStartedLevel) {
      world.justStartedLevel = false;
    }

    bubbles.forEach((bubble) => {
      if (attached || bubble.popped) return;
      if (dist(candy.x, candy.y, bubble.x, bubble.y) < bubble.radius + candy.radius * 0.5) {
        candy.inBubble = true;
        candy.falling = true;
        candy.vx *= 0.75;
        candy.vy = BUBBLE_RISE_SPEED;
        candy.bubbleDrift = bubble.drift;
        candy.syncSpinFromMotion();
        bubble.popped = true;
      }
    });

    if (candy.inBubble && candy.y - candy.radius < 20) {
      candy.y = candy.radius + 20;
      popBubble(candy);
    }

    obstacles.forEach((obs) => resolveCandyObstacle(candy, obs, dt));

    ropes.forEach((rope) => {
      if (!rope.active || rope.attachedToCandy) return;
      rope.points.forEach((p) => {
        if (p.pinned) return;
        obstacles.forEach((obs) => resolvePointRect(p, obs));
      });
    });

    updateCandySurfaceRoll(candy, obstacles, h, dt);

    if (dist(candy.x, candy.y, omNom.x, omNom.y) < candy.radius + omNom.radius * 0.7) {
      candy.collected = true;
      omNom.eating = true;
      omNom.eatTime = 0;
      omNom.biteX = candy.x;
      omNom.biteY = candy.y;
      omNom.mouthOpen = 0.15;
      omNom.happy = 0;
      candy.eatVisible = true;
      candy.drawX = candy.x;
      candy.drawY = candy.y;
      candy.drawScale = 1;
      destroyCandyRopeSegments(world);
      return { won: true, lost: false,starsCollected: world.stars.filter((s) => s.collected).length };
    }

    const settledOnGround = candy.falling && candy.y >= h - candy.radius - 2 && Math.abs(candy.vy) < 30;
    const missedOmNom = settledOnGround &&
      dist(candy.x, candy.y, omNom.x, omNom.y) > omNom.radius + candy.radius;

    if (missedOmNom) {
      return startLoseSequence(world, 'miss');
    }

    return { won: false, lost: false,starsCollected: world.stars.filter((s) => s.collected).length };
  }

  function cutHitsBubble(candy, x1, y1, x2, y2) {
    if (!candy.inBubble) return false;
    const cx = candy.x;
    const cy = candy.y;
    const r = candy.radius * 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const nearX = x1 + t * dx;
    const nearY = y1 + t * dy;
    const distSq = (cx - nearX) * (cx - nearX) + (cy - nearY) * (cy - nearY);
    return distSq < r * r;
  }

  function processCut(world, x1, y1, x2, y2) {
    if (cutHitsBubble(world.candy, x1, y1, x2, y2)) {
      popBubble(world.candy);
    }

    world.bubbles.forEach((bubble) => {
      if (!bubble.popped && lineIntersectsCircle(x1, y1, x2, y2, bubble.x, bubble.y, bubble.radius)) {
        bubble.popped = true;
      }
    });

    let cut = false;
    for (const rope of world.candy.attachedRopes.slice()) {
      for (const seg of rope.getSegments()) {
        const hit = lineIntersect(x1, y1, x2, y2, seg.p1.x, seg.p1.y, seg.p2.x, seg.p2.y);
        if (!hit) continue;
        cut = splitRopeAt(world, rope, seg.index, hit) || cut;
        break;
      }
    }
    if (cut) world.candy.falling = !isCandyAttached(world);
    return cut;
  }

  function processCutPath(world, points) {
    let anyCut = false;
    for (let i = 1; i < points.length; i++) {
      if (processCut(world, points[i - 1].x, points[i - 1].y, points[i].x, points[i].y)) {
        anyCut = true;
      }
    }
    return anyCut;
  }

  function popBubble(candy) {
    if (!candy.inBubble) return false;
    candy.inBubble = false;
    candy.bubbleDrift = 0;
    candy.vy = Math.max(candy.vy * 0.1, 45);
    candy.syncSpinFromMotion();
    return true;
  }

  return {
    createWorld,
    updateWorld,
    processCut,
    processCutPath,
    popBubble,
    GRAVITY,
    CANDY_RADIUS_NORM
  };
})();
