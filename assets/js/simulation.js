/* ==========================================================================
   Động cơ mô phỏng cháy rừng (Automat tế bào xác suất trên Canvas)
   Hỗ trợ:
   - Bộ sinh số ngẫu nhiên có seed (mulberry32) để so sánh A/B công bằng
   - Chỉ số nguy cơ cháy 0–100 chia 5 cấp I–V (minh họa nguyên lí)
   - Chuyển trạng thái: Chưa cháy -> Cháy mặt đất -> Cháy tán -> Tro
   - Chế độ Đơn & Chế độ So sánh A/B (khóa đồng bộ mọi thông số còn lại)
   - 5 kịch bản mẫu + Biểu đồ đường % diện tích cháy + Kết luận tự động
   ========================================================================== */
(function () {
  'use strict';

  window.ChayRung = window.ChayRung || {};

  /* ------------------------------------------------------------------------
     1. HẰNG SỐ CẤU HÌNH (Nhóm dễ dàng điều chỉnh tại đây)
     ------------------------------------------------------------------------ */
  var RISK_WEIGHTS = {
    // Trọng số chỉ số nguy cơ cháy (tổng tối đa lý thuyết ~100 trước hiệu chỉnh)
    tempMin: 15,
    tempMax: 42,
    tempMaxPoints: 22,
    humidityMin: 15,
    humidityMax: 95,
    humidityMaxPoints: 24,
    windPoints: [0, 7, 15, 23],         // Lặng, Nhẹ, Vừa, Mạnh
    fuelPoints: [4, 18, 31],            // Ẩm, Hơi khô, Rất khô
    dampCapMultiplier: 0.72,            // Lớp lá ẩm làm giảm tổng điểm nguy cơ
    forestBonus: { pine: 3, eucalyptus: 4, acacia: 0 },
    continuityBonus: [-3, 0, 4],        // Rời rạc, Trung bình, Liền mạch
    ladderBonus: 4,
    slopeBonus: 4
  };

  var SIM_PARAMS = {
    cols: 80,
    rows: 50,
    // Hệ số khô cơ bản của 3 trạng thái lớp lá/cỏ
    fuelBaseDryness: [0.11, 0.36, 0.78],
    // Hệ số tốc độ gió cho vector hướng
    windStrength: [0, 0.55, 1.05, 1.60],
    // Ảnh hưởng loại rừng tới độ dễ cháy & nguy cơ cháy tán
    forestProps: {
      pine:       { name: 'Rừng thông',    flammability: 1.12, crownBias: 1.25 },
      eucalyptus: { name: 'Rừng bạch đàn', flammability: 1.16, crownBias: 1.28 },
      acacia:     { name: 'Rừng keo',      flammability: 0.94, crownBias: 0.90 }
    },
    // Mật độ phủ vật liệu ứng với Rời rạc / Trung bình / Liền mạch
    continuityThresholds: [0.42, 0.72, 0.95],
    // Xác suất lan cơ bản mỗi bước từ 1 ô đang cháy sang 1 ô lân cận
    baseSpreadRate: 0.25
  };

  // Mã loại vật liệu & trạng thái ô
  var CELL_TYPE = { EMPTY: 0, GRASS: 1, LEAF: 2, BRANCH: 3, TREE: 4 };
  var CELL_STATE = { UNBURNED: 0, SURFACE: 1, CROWN: 2, ASH: 3 };

  var WIND_LABELS = ['Lặng', 'Nhẹ', 'Vừa', 'Mạnh'];
  var FUEL_LABELS = ['Ẩm', 'Hơi khô', 'Rất khô'];
  var CONT_LABELS = ['Rời rạc', 'Trung bình', 'Liền mạch'];
  var DIR_VECTORS = {
    N:  { dx:  0, dy: -1, label: 'Bắc (↑)' },
    NE: { dx:  1, dy: -1, label: 'Đông Bắc (↗)' },
    E:  { dx:  1, dy:  0, label: 'Đông (→)' },
    SE: { dx:  1, dy:  1, label: 'Đông Nam (↘)' },
    S:  { dx:  0, dy:  1, label: 'Nam (↓)' },
    SW: { dx: -1, dy:  1, label: 'Tây Nam (↙)' },
    W:  { dx: -1, dy:  0, label: 'Tây (←)' },
    NW: { dx: -1, dy: -1, label: 'Tây Bắc (↖)' }
  };

  // Bảng màu khớp biến CSS của website
  var COLORS = {
    empty: '#DDD8C8',
    grass: '#95AA6A',
    leaf: '#B69A61',
    branch: '#8A6F49',
    tree: '#2B5B3F',
    treeLadder: '#224932',
    surfaceFire: '#E3A33B',
    surfaceCore: '#F4C55E',
    crownFire: '#C8572B',
    crownFlash: '#FFDF7D',
    ash: '#9A9A92',
    ashChar: '#6B6B65'
  };

  /* ------------------------------------------------------------------------
     2. BỘ SINH SỐ NGẪU NHIÊN CÓ SEED (Mulberry32)
     ------------------------------------------------------------------------ */
  function createMulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Hàm băm xác định theo (seed, step, cellIdx, salt) giúp A và B dùng cùng chuỗi ngẫu nhiên tại mỗi bước
  function deterministicRand(seed, step, cellIdx, salt) {
    var h = (seed ^ Math.imul(step + 1, 374761393) ^ Math.imul(cellIdx + 1, 668265263) ^ Math.imul(salt + 1, 2147483647)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function cloneParams(p) {
    return {
      temp: p.temp,
      humidity: p.humidity,
      wind: p.wind,
      windDir: p.windDir,
      fuelMoisture: p.fuelMoisture,
      forestType: p.forestType,
      continuity: p.continuity,
      ladder: Boolean(p.ladder),
      slope: p.slope
    };
  }

  /* ------------------------------------------------------------------------
     3. TÍNH CHỈ SỐ NGUY CƠ CHÁY (0–100, CẤP I–V) — MINH HỌA NGUYÊN LÍ
     ------------------------------------------------------------------------ */
  function calculateRisk(params) {
    var tempNorm = clamp((params.temp - RISK_WEIGHTS.tempMin) / (RISK_WEIGHTS.tempMax - RISK_WEIGHTS.tempMin), 0, 1);
    var humNorm = clamp((RISK_WEIGHTS.humidityMax - params.humidity) / (RISK_WEIGHTS.humidityMax - RISK_WEIGHTS.humidityMin), 0, 1);

    var rawScore =
      tempNorm * RISK_WEIGHTS.tempMaxPoints +
      humNorm * RISK_WEIGHTS.humidityMaxPoints +
      RISK_WEIGHTS.windPoints[params.wind] +
      RISK_WEIGHTS.fuelPoints[params.fuelMoisture];

    if (params.fuelMoisture === 0) {
      rawScore = rawScore * RISK_WEIGHTS.dampCapMultiplier;
    }

    rawScore += RISK_WEIGHTS.forestBonus[params.forestType] || 0;
    rawScore += RISK_WEIGHTS.continuityBonus[params.continuity] || 0;
    if (params.ladder) rawScore += RISK_WEIGHTS.ladderBonus;
    if (params.slope === 'uphill') rawScore += RISK_WEIGHTS.slopeBonus;

    var score = Math.round(clamp(rawScore, 0, 100));

    var level, label, badgeBg, badgeColor;
    if (score <= 20) {
      level = 1; label = 'Cấp I – Thấp'; badgeBg = '#E7EFEA'; badgeColor = '#1F4632';
    } else if (score <= 40) {
      level = 2; label = 'Cấp II – Trung bình'; badgeBg = '#F1F5D8'; badgeColor = '#3A5311';
    } else if (score <= 60) {
      level = 3; label = 'Cấp III – Cao'; badgeBg = '#FCF3DC'; badgeColor = '#704905';
    } else if (score <= 80) {
      level = 4; label = 'Cấp IV – Nguy hiểm'; badgeBg = '#FCECE5'; badgeColor = '#9E3E19';
    } else {
      level = 5; label = 'Cấp V – Cực kỳ nguy hiểm'; badgeBg = '#F9D8D4'; badgeColor = '#8E1D12';
    }

    // Sinh 2–3 câu giải thích tự động theo thông số hiện tại
    var explanations = [];
    if (params.fuelMoisture === 0) {
      explanations.push('Lớp lá/cỏ đang ẩm nên cần rất nhiều nhiệt để làm bay hơi nước trước khi bén lửa.');
    } else if (params.fuelMoisture === 2) {
      explanations.push('Vật liệu cháy mịn đang rất khô nên chỉ cần mồi lửa nhỏ là có thể bén nhanh.');
    } else {
      explanations.push('Lớp lá/cỏ ở mức hơi khô; lửa có thể bắt cháy và duy trì khi có gió thuận.');
    }

    if (params.humidity <= 35) {
      explanations.push('Độ ẩm không khí thấp (' + params.humidity + '%) hút ẩm từ lá và cỏ nhanh hơn, làm tăng khả năng bén lửa.');
    } else if (params.humidity >= 70) {
      explanations.push('Độ ẩm không khí cao (' + params.humidity + '%) hạn chế tốc độ khô của lớp phủ bề mặt.');
    } else {
      explanations.push('Nhiệt độ ' + params.temp + '°C kết hợp độ ẩm không khí ' + params.humidity + '% làm lớp lá mặt đất khô dần theo thời gian.');
    }

    if (params.wind >= 2 && params.ladder) {
      explanations.push('Gió ' + WIND_LABELS[params.wind].toLowerCase() + ' kết hợp có thang nhiên liệu làm tăng mạnh nguy cơ lửa mặt đất leo lên cháy tán.');
    } else if (params.wind >= 2) {
      explanations.push('Gió ' + WIND_LABELS[params.wind].toLowerCase() + ' cung cấp thêm oxy và đẩy ngọn lửa lan nhanh về phía xuôi gió.');
    } else if (params.ladder) {
      explanations.push('Sự có mặt của thang nhiên liệu tạo cầu nối thẳng đứng từ mặt đất lên tán cây.');
    }

    return {
      score: score,
      level: level,
      label: label,
      badgeBg: badgeBg,
      badgeColor: badgeColor,
      explanations: explanations
    };
  }

  /* ------------------------------------------------------------------------
     4. LỚP ENGINE LƯỚI AUTOMAT TẾ BÀO (FireGridSimulation)
     ------------------------------------------------------------------------ */
  function FireGridSimulation(options) {
    options = options || {};
    this.cols = options.cols || SIM_PARAMS.cols;
    this.rows = options.rows || SIM_PARAMS.rows;
    this.totalCells = this.cols * this.rows;
    this.mapSeed = options.mapSeed || 202612;
    this.simSeed = options.simSeed || 9001;
    this.params = cloneParams(options.params || {
      temp: 32,
      humidity: 45,
      wind: 1,
      windDir: 'E',
      fuelMoisture: 1,
      forestType: 'pine',
      continuity: 1,
      ladder: false,
      slope: 'flat'
    });

    this.types = new Uint8Array(this.totalCells);
    this.states = new Uint8Array(this.totalCells);
    this.timers = new Uint8Array(this.totalCells);
    this.hasLadderCell = new Uint8Array(this.totalCells);
    this.everCrown = new Uint8Array(this.totalCells);

    this.stepCount = 0;
    this.burnableCount = 0;
    this.burnedTotal = 0;
    this.activeSurface = 0;
    this.activeCrown = 0;
    this.crownEventsTotal = 0;
    this.history = [];
    this.ignitionPoint = {
      col: Math.floor(this.cols * 0.3),
      row: Math.floor(this.rows * 0.5)
    };

    this.generateMap();
  }

  // Tạo nhiễu cụm mượt để vật liệu phân bố tự nhiên (không bị chấm li ti rời rạc nhân tạo)
  FireGridSimulation.prototype.generateMap = function () {
    var rand = createMulberry32(this.mapSeed);
    var cols = this.cols;
    var rows = this.rows;
    var coarseW = Math.ceil(cols / 4) + 2;
    var coarseH = Math.ceil(rows / 4) + 2;
    var coarseFuel = new Float32Array(coarseW * coarseH);
    var coarseTree = new Float32Array(coarseW * coarseH);

    var i;
    for (i = 0; i < coarseFuel.length; i += 1) {
      coarseFuel[i] = rand();
      coarseTree[i] = rand();
    }

    function sampleCoarse(arr, x, y) {
      var gx = x / 4;
      var gy = y / 4;
      var x0 = Math.floor(gx);
      var y0 = Math.floor(gy);
      var fx = gx - x0;
      var fy = gy - y0;
      var v00 = arr[y0 * coarseW + x0];
      var v10 = arr[y0 * coarseW + (x0 + 1)];
      var v01 = arr[(y0 + 1) * coarseW + x0];
      var v11 = arr[(y0 + 1) * coarseW + (x0 + 1)];
      var a = v00 * (1 - fx) + v10 * fx;
      var b = v01 * (1 - fx) + v11 * fx;
      return a * (1 - fy) + b * fy;
    }

    var threshold = SIM_PARAMS.continuityThresholds[this.params.continuity];
    this.burnableCount = 0;

    for (var r = 0; r < rows; r += 1) {
      for (var c = 0; c < cols; c += 1) {
        var idx = r * cols + c;
        var patchVal = sampleCoarse(coarseFuel, c, r) * 0.72 + rand() * 0.28;
        var treeVal = sampleCoarse(coarseTree, c, r) * 0.65 + rand() * 0.35;

        this.states[idx] = CELL_STATE.UNBURNED;
        this.timers[idx] = 0;
        this.everCrown[idx] = 0;
        this.hasLadderCell[idx] = 0;

        // Ở chế độ rời rạc, dùng ngưỡng cụm rõ ràng để tạo khoảng đất trống ngăn cách
        var hasFuel;
        if (this.params.continuity === 0) {
          hasFuel = sampleCoarse(coarseFuel, c, r) > 0.51 && rand() > 0.10;
        } else {
          hasFuel = patchVal < threshold;
        }

        if (!hasFuel) {
          this.types[idx] = CELL_TYPE.EMPTY;
          continue;
        }

        this.burnableCount += 1;

        // Xác suất xuất hiện cụm cây có tán (~18–22% ô có vật liệu)
        var treeCutoff = this.params.continuity === 0 ? 0.68 : 0.61;
        if (treeVal > treeCutoff) {
          this.types[idx] = CELL_TYPE.TREE;
          if (this.params.ladder && rand() < 0.85) {
            this.hasLadderCell[idx] = 1;
          }
        } else {
          var matRoll = rand();
          if (matRoll < 0.34) {
            this.types[idx] = CELL_TYPE.GRASS;
          } else if (matRoll < 0.82) {
            this.types[idx] = CELL_TYPE.LEAF;
          } else {
            this.types[idx] = CELL_TYPE.BRANCH;
          }
        }
      }
    }

    this.resetFireStateOnly();
  };

  // Đặt lại trạng thái cháy về ban đầu nhưng giữ nguyên bản đồ & thông số
  FireGridSimulation.prototype.resetFireStateOnly = function () {
    for (var i = 0; i < this.totalCells; i += 1) {
      this.states[i] = CELL_STATE.UNBURNED;
      this.timers[i] = 0;
      this.everCrown[i] = 0;
    }
    this.stepCount = 0;
    this.burnedTotal = 0;
    this.activeSurface = 0;
    this.activeCrown = 0;
    this.crownEventsTotal = 0;
    this.history = [{ step: 0, burnedPct: 0, crownPct: 0 }];
  };

  // Cập nhật thông số (giữ nguyên mapSeed để so sánh công bằng, chỉ cập nhật khi cấu trúc bản đồ đổi)
  FireGridSimulation.prototype.updateParams = function (newParams, regenerateIfTopologyChanged) {
    var prevCont = this.params.continuity;
    var prevLadder = this.params.ladder;
    var prevForest = this.params.forestType;
    this.params = cloneParams(newParams);

    if (regenerateIfTopologyChanged && (prevCont !== this.params.continuity || prevLadder !== this.params.ladder || prevForest !== this.params.forestType)) {
      this.generateMap();
    } else {
      // Cập nhật cờ thang nhiên liệu trên cây hiện có
      var rand = createMulberry32(this.mapSeed + 77);
      for (var i = 0; i < this.totalCells; i += 1) {
        if (this.types[i] === CELL_TYPE.TREE) {
          this.hasLadderCell[i] = (this.params.ladder && rand() < 0.85) ? 1 : 0;
        }
      }
    }
  };

  // Châm lửa tại tọa độ (col, row), tự tìm ô có vật liệu lân cận nếu ô trúng đất trống
  FireGridSimulation.prototype.igniteAt = function (col, row) {
    col = clamp(Math.round(col), 0, this.cols - 1);
    row = clamp(Math.round(row), 0, this.rows - 1);
    this.ignitionPoint = { col: col, row: row };

    var radiusLimit = 4;
    var ignited = 0;
    for (var radius = 0; radius <= radiusLimit && ignited === 0; radius += 1) {
      for (var dr = -radius; dr <= radius; dr += 1) {
        for (var dc = -radius; dc <= radius; dc += 1) {
          var nr = row + dr;
          var nc = col + dc;
          if (nr < 0 || nr >= this.rows || nc < 0 || nc >= this.cols) continue;
          var idx = nr * this.cols + nc;
          if (this.types[idx] !== CELL_TYPE.EMPTY && this.states[idx] === CELL_STATE.UNBURNED) {
            this.states[idx] = CELL_STATE.SURFACE;
            this.timers[idx] = this.getBurnDuration(this.types[idx], false);
            ignited += 1;
          }
        }
      }
    }

    // Đảm bảo điểm mồi ban đầu cháy đủ khỏe ở bán kính 1 ô nếu là vùng nhiên liệu
    if (ignited > 0) {
      for (var dr2 = -1; dr2 <= 1; dr2 += 1) {
        for (var dc2 = -1; dc2 <= 1; dc2 += 1) {
          var r2 = row + dr2;
          var c2 = col + dc2;
          if (r2 < 0 || r2 >= this.rows || c2 < 0 || c2 >= this.cols) continue;
          var idx2 = r2 * this.cols + c2;
          if (this.types[idx2] !== CELL_TYPE.EMPTY && this.states[idx2] === CELL_STATE.UNBURNED) {
            this.states[idx2] = CELL_STATE.SURFACE;
            this.timers[idx2] = this.getBurnDuration(this.types[idx2], false);
          }
        }
      }
    }

    this.recountStats();
    if (this.history.length <= 1) {
      this.history = [{ step: 0, burnedPct: this.getBurnedPercent(), crownPct: this.getCrownPercent() }];
    }
    return ignited > 0;
  };

  FireGridSimulation.prototype.getBurnDuration = function (cellType, isCrown) {
    if (isCrown) return 4;
    if (cellType === CELL_TYPE.GRASS) return 2;
    if (cellType === CELL_TYPE.LEAF) return 2;
    if (cellType === CELL_TYPE.BRANCH) return 4;
    if (cellType === CELL_TYPE.TREE) return 3;
    return 2;
  };

  FireGridSimulation.prototype.computeDryness = function () {
    var base = SIM_PARAMS.fuelBaseDryness[this.params.fuelMoisture];
    // Nhiệt độ cao và độ ẩm không khí thấp làm lớp vật liệu mịn khô hơn
    var tempAdj = (this.params.temp - 28) * 0.008;
    var humAdj = (50 - this.params.humidity) * 0.0048;
    return clamp(base + tempAdj + humAdj, 0.05, 1.15);
  };

  // Chạy 1 bước thời gian của automat tế bào
  FireGridSimulation.prototype.step = function () {
    if (this.activeSurface === 0 && this.activeCrown === 0) {
      return false;
    }

    var cols = this.cols;
    var rows = this.rows;
    var p = this.params;
    var dryness = this.computeDryness();
    var fProps = SIM_PARAMS.forestProps[p.forestType] || SIM_PARAMS.forestProps.pine;
    var windVec = DIR_VECTORS[p.windDir] || DIR_VECTORS.E;
    var windMag = Math.hypot(windVec.dx, windVec.dy) || 1;
    var wx = windVec.dx / windMag;
    var wy = windVec.dy / windMag;
    var windStr = SIM_PARAMS.windStrength[p.wind];

    var nextStates = new Uint8Array(this.states);
    var nextTimers = new Uint8Array(this.timers);
    var nextCrownFlags = new Uint8Array(this.everCrown);

    var neighbors = [
      [-1, 0, 1.0], [1, 0, 1.0], [0, -1, 1.0], [0, 1, 1.0],
      [-1, -1, 0.72], [1, -1, 0.72], [-1, 1, 0.72], [1, 1, 0.72]
    ];

    var stepNum = this.stepCount + 1;

    for (var r = 0; r < rows; r += 1) {
      for (var c = 0; c < cols; c += 1) {
        var idx = r * cols + c;
        var st = this.states[idx];

        if (st !== CELL_STATE.SURFACE && st !== CELL_STATE.CROWN) continue;

        // 1. Kiểm tra chuyển cháy mặt đất -> cháy tán tại ô cây có tán
        if (st === CELL_STATE.SURFACE && this.types[idx] === CELL_TYPE.TREE) {
          var ladderFactor = this.hasLadderCell[idx] ? 1.0 : 0.0;
          var extremeWindFallback = (!ladderFactor && p.wind === 3 && p.fuelMoisture === 2 && fProps.crownBias > 1.0) ? 0.05 : 0.0;
          if (ladderFactor > 0 || extremeWindFallback > 0) {
            var pCrown = (ladderFactor * 0.44 * dryness * fProps.crownBias * (1 + 0.22 * p.wind)) + extremeWindFallback;
            if (deterministicRand(this.simSeed, stepNum, idx, 11) < pCrown) {
              nextStates[idx] = CELL_STATE.CROWN;
              nextTimers[idx] = this.getBurnDuration(CELL_TYPE.TREE, true);
              nextCrownFlags[idx] = 1;
            }
          }
        }

        // 2. Lan lửa sang 8 ô lân cận
        var isSourceCrown = st === CELL_STATE.CROWN;
        var sourceHeat = isSourceCrown ? 1.55 : (this.types[idx] === CELL_TYPE.BRANCH ? 1.25 : 1.0);

        for (var n = 0; n < neighbors.length; n += 1) {
          var dc = neighbors[n][0];
          var dr = neighbors[n][1];
          var distWeight = neighbors[n][2];
          var nc = c + dc;
          var nr = r + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

          var nIdx = nr * cols + nc;
          var nType = this.types[nIdx];
          if (nType === CELL_TYPE.EMPTY) continue;

          var nState = this.states[nIdx];
          // Tán cây đang cháy mặt đất vẫn có thể bị nung thành cháy tán bởi ô cháy tán kề bên
          if (nState === CELL_STATE.SURFACE && isSourceCrown && nType === CELL_TYPE.TREE) {
            var pJumpCrown = clamp(0.46 * dryness * fProps.crownBias * (1 + 0.2 * p.wind), 0, 0.95);
            if (deterministicRand(this.simSeed, stepNum, nIdx, 29 + n) < pJumpCrown) {
              nextStates[nIdx] = CELL_STATE.CROWN;
              nextTimers[nIdx] = this.getBurnDuration(CELL_TYPE.TREE, true);
              nextCrownFlags[nIdx] = 1;
            }
            continue;
          }

          if (nState !== CELL_STATE.UNBURNED) continue;

          // Vector đơn vị hướng lan
          var len = Math.hypot(dc, dr) || 1;
          var nx = dc / len;
          var ny = dr / len;

          // Hệ số gió theo hướng
          var dotWind = nx * wx + ny * wy;
          var windMult = Math.exp(windStr * 0.78 * dotWind) * (0.85 + 0.24 * p.wind);

          // Hệ số địa hình dốc lên (dốc lên về phía Bắc: ny < 0)
          var slopeMult = 1.0;
          if (p.slope === 'uphill') {
            var uphillDot = -ny;
            slopeMult = uphillDot >= 0 ? (1 + 0.92 * uphillDot) : Math.max(0.55, 1 + 0.42 * uphillDot);
          }

          // Hệ số loại vật liệu đích
          var typeMult = 1.0;
          if (nType === CELL_TYPE.GRASS) typeMult = 1.15;
          else if (nType === CELL_TYPE.LEAF) typeMult = 1.06;
          else if (nType === CELL_TYPE.BRANCH) typeMult = 0.80;
          else if (nType === CELL_TYPE.TREE) typeMult = 0.95;

          var pIgnite = SIM_PARAMS.baseSpreadRate * dryness * fProps.flammability * typeMult * sourceHeat * windMult * slopeMult * distWeight;
          pIgnite = clamp(pIgnite, 0, 0.96);

          if (deterministicRand(this.simSeed, stepNum, nIdx, 100 + n) < pIgnite) {
            // Cháy tán có thể truyền trực tiếp sang tán cây lân cận nếu cây có tán đứng cạnh
            if (isSourceCrown && nType === CELL_TYPE.TREE && (this.hasLadderCell[nIdx] || p.wind >= 2)) {
              nextStates[nIdx] = CELL_STATE.CROWN;
              nextTimers[nIdx] = this.getBurnDuration(CELL_TYPE.TREE, true);
              nextCrownFlags[nIdx] = 1;
            } else {
              nextStates[nIdx] = CELL_STATE.SURFACE;
              nextTimers[nIdx] = this.getBurnDuration(nType, false);
            }
          }
        }

        // 3. Nếu đang cháy tán và gió vừa/mạnh, có thể bắn tàn lửa ngắn 2 ô xuôi gió
        if (isSourceCrown && p.wind >= 2) {
          var sparkCol = Math.round(c + wx * 2);
          var sparkRow = Math.round(r + wy * 2);
          if (sparkCol >= 0 && sparkCol < cols && sparkRow >= 0 && sparkRow < rows) {
            var sIdx = sparkRow * cols + sparkCol;
            if (this.types[sIdx] !== CELL_TYPE.EMPTY && this.states[sIdx] === CELL_STATE.UNBURNED) {
              var pSpark = clamp(0.18 * dryness * (p.wind === 3 ? 1.5 : 0.9), 0, 0.45);
              if (deterministicRand(this.simSeed, stepNum, sIdx, 313) < pSpark) {
                var igniteCrownDirect = this.types[sIdx] === CELL_TYPE.TREE && (this.hasLadderCell[sIdx] || p.wind === 3);
                nextStates[sIdx] = igniteCrownDirect ? CELL_STATE.CROWN : CELL_STATE.SURFACE;
                nextTimers[sIdx] = this.getBurnDuration(this.types[sIdx], igniteCrownDirect);
                if (igniteCrownDirect) nextCrownFlags[sIdx] = 1;
              }
            }
          }
        }

        // 4. Giảm thời gian cháy -> chuyển thành tro
        if (nextTimers[idx] > 1) {
          nextTimers[idx] -= 1;
        } else {
          nextStates[idx] = CELL_STATE.ASH;
          nextTimers[idx] = 0;
        }
      }
    }

    this.states = nextStates;
    this.timers = nextTimers;
    this.everCrown = nextCrownFlags;
    this.stepCount = stepNum;
    this.recountStats();
    this.history.push({
      step: this.stepCount,
      burnedPct: this.getBurnedPercent(),
      crownPct: this.getCrownPercent()
    });
    return true;
  };

  FireGridSimulation.prototype.recountStats = function () {
    var burned = 0;
    var surf = 0;
    var crown = 0;
    var crownTotal = 0;
    for (var i = 0; i < this.totalCells; i += 1) {
      var st = this.states[i];
      if (st !== CELL_STATE.UNBURNED) burned += 1;
      if (st === CELL_STATE.SURFACE) surf += 1;
      if (st === CELL_STATE.CROWN) crown += 1;
      if (this.everCrown[i] === 1) crownTotal += 1;
    }
    this.burnedTotal = burned;
    this.activeSurface = surf;
    this.activeCrown = crown;
    this.crownEventsTotal = crownTotal;
  };

  FireGridSimulation.prototype.getBurnedPercent = function () {
    if (this.burnableCount <= 0) return 0;
    return Number(((this.burnedTotal / this.burnableCount) * 100).toFixed(1));
  };

  FireGridSimulation.prototype.getCrownPercent = function () {
    if (this.burnableCount <= 0) return 0;
    return Number(((this.crownEventsTotal / this.burnableCount) * 100).toFixed(1));
  };

  FireGridSimulation.prototype.getSpreadSpeed = function () {
    if (this.stepCount <= 0) return 0;
    return Number((this.burnedTotal / this.stepCount).toFixed(1));
  };

  // Vẽ lưới lên Canvas HiDPI
  FireGridSimulation.prototype.renderToCanvas = function (canvas, tickPhase, reducedMotion) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var dpr = window.devicePixelRatio || 1;
    var cssW = canvas.clientWidth || canvas.width;
    var cssH = Math.round(cssW * (this.rows / this.cols));
    if (cssH <= 0) cssH = 260;

    var targetW = Math.round(cssW * dpr);
    var targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.height = cssH + 'px';
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    var cellW = cssW / this.cols;
    var cellH = cssH / this.rows;
    var cols = this.cols;
    var rows = this.rows;

    for (var r = 0; r < rows; r += 1) {
      for (var c = 0; c < cols; c += 1) {
        var idx = r * cols + c;
        var t = this.types[idx];
        var st = this.states[idx];
        var x = c * cellW;
        var y = r * cellH;
        var w = Math.ceil(cellW);
        var h = Math.ceil(cellH);

        if (st === CELL_STATE.UNBURNED) {
          if (t === CELL_TYPE.EMPTY) ctx.fillStyle = COLORS.empty;
          else if (t === CELL_TYPE.GRASS) ctx.fillStyle = COLORS.grass;
          else if (t === CELL_TYPE.LEAF) ctx.fillStyle = COLORS.leaf;
          else if (t === CELL_TYPE.BRANCH) ctx.fillStyle = COLORS.branch;
          else ctx.fillStyle = this.hasLadderCell[idx] ? COLORS.treeLadder : COLORS.tree;
          ctx.fillRect(x, y, w, h);

          // Vẽ dấu tán cây & dấu thang nhiên liệu nhẹ nếu ô đủ lớn
          if (t === CELL_TYPE.TREE && cellW >= 4.5) {
            ctx.fillStyle = '#193B28';
            ctx.fillRect(x + cellW * 0.22, y + cellH * 0.22, cellW * 0.56, cellH * 0.56);
            if (this.hasLadderCell[idx]) {
              ctx.fillStyle = '#B89A58';
              ctx.fillRect(x + cellW * 0.3, y + cellH * 0.72, cellW * 0.4, Math.max(1, cellH * 0.16));
            }
          }
        } else if (st === CELL_STATE.SURFACE) {
          ctx.fillStyle = COLORS.surfaceFire;
          ctx.fillRect(x, y, w, h);
          if (!reducedMotion && ((c + r + tickPhase) % 2 === 0)) {
            ctx.fillStyle = COLORS.surfaceCore;
            ctx.fillRect(x + cellW * 0.2, y + cellH * 0.2, cellW * 0.6, cellH * 0.6);
          }
        } else if (st === CELL_STATE.CROWN) {
          var flash = !reducedMotion && ((c * 3 + r * 5 + tickPhase) % 3 === 0);
          ctx.fillStyle = flash ? COLORS.crownFlash : COLORS.crownFire;
          ctx.fillRect(x - 0.5, y - 0.5, w + 1, h + 1);
          ctx.strokeStyle = '#7D200C';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, w, h);
        } else {
          ctx.fillStyle = this.everCrown[idx] ? COLORS.ashChar : COLORS.ash;
          ctx.fillRect(x, y, w, h);
        }
      }
    }

    // Vẽ chấm đánh dấu điểm châm lửa ban đầu
    var ix = (this.ignitionPoint.col + 0.5) * cellW;
    var iy = (this.ignitionPoint.row + 0.5) * cellH;
    ctx.beginPath();
    ctx.arc(ix, iy, Math.max(3, Math.min(5, cellW * 0.6)), 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vẽ thẻ chỉ hướng gió & dốc lên ở góc trên phải
    var windVec = DIR_VECTORS[this.params.windDir] || DIR_VECTORS.E;
    var windTag = this.params.wind === 0 ? 'Lặng gió' : 'Gió ' + WIND_LABELS[this.params.wind] + ' ' + windVec.label.slice(-2, -1);
    if (this.params.slope === 'uphill') windTag += ' · Dốc ↑';
    ctx.font = '600 11px sans-serif';
    var badgeW = Math.ceil(ctx.measureText(windTag).width) + 16;
    ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
    ctx.strokeStyle = '#2B3F33';
    ctx.lineWidth = 1;
    ctx.fillRect(cssW - badgeW - 8, 8, badgeW, 24);
    ctx.strokeRect(cssW - badgeW - 8, 8, badgeW, 24);
    ctx.fillStyle = '#1F4632';
    ctx.fillText(windTag, cssW - badgeW, 24);

    ctx.restore();
  };

  window.ChayRung.FireGridSimulation = FireGridSimulation;
  window.ChayRung.calculateRisk = calculateRisk;
  window.ChayRung.SIM_CONSTANTS = {
    RISK_WEIGHTS: RISK_WEIGHTS,
    SIM_PARAMS: SIM_PARAMS,
    CELL_TYPE: CELL_TYPE,
    CELL_STATE: CELL_STATE
  };

  /* ------------------------------------------------------------------------
     5. GIAO DIỆN TRANG "THỬ TÌNH HUỐNG" (ĐƠN & SO SÁNH A/B)
     ------------------------------------------------------------------------ */
  function initSimulationPage() {
    var root = document.getElementById('sim-app');
    if (!root) return;

    var presets = (window.ChayRung.DATA && window.ChayRung.DATA.SIM_PRESETS) || [];
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Trạng thái ứng dụng
    var appState = {
      mode: 'single',       // 'single' | 'ab'
      activePresetId: null,
      diffKey: 'wind',      // Biến được phép khác giữa A và B trong chế độ A/B
      speed: 1,             // 1 | 2 | 4
      running: false,
      mapSeed: 202612,
      simSeed: 9001,
      tickPhase: 0,
      paramsA: cloneParams(presets[0] ? presets[0].shared : {
        temp: 32, humidity: 45, wind: 1, windDir: 'E', fuelMoisture: 1,
        forestType: 'pine', continuity: 1, ladder: false, slope: 'flat'
      }),
      paramsB: cloneParams(presets[0] ? presets[0].shared : {
        temp: 32, humidity: 45, wind: 3, windDir: 'E', fuelMoisture: 1,
        forestType: 'pine', continuity: 1, ladder: false, slope: 'flat'
      })
    };
    if (presets[0]) {
      appState.paramsA[presets[0].diffKey] = presets[0].valueA;
      appState.paramsB[presets[0].diffKey] = presets[0].valueB;
    }

    var simA = new FireGridSimulation({ mapSeed: appState.mapSeed, simSeed: appState.simSeed, params: appState.paramsA });
    var simB = new FireGridSimulation({ mapSeed: appState.mapSeed, simSeed: appState.simSeed, params: appState.paramsB });

    // Tham chiếu DOM
    var btnModeSingle = document.getElementById('mode-single');
    var btnModeAB = document.getElementById('mode-ab');
    var presetBar = document.getElementById('preset-bar');
    var presetNote = document.getElementById('preset-note');
    var abControlsBox = document.getElementById('ab-controls-box');
    var diffSelect = document.getElementById('ab-diff-select');
    var abVariantContainer = document.getElementById('ab-variant-controls');

    // Điều khiển chung (4 chính + 4 nâng cao)
    var tempSlider = document.getElementById('ctrl-temp');
    var tempVal = document.getElementById('val-temp');
    var humSlider = document.getElementById('ctrl-humidity');
    var humVal = document.getElementById('val-humidity');
    var windButtons = document.querySelectorAll('[data-wind]');
    var windVal = document.getElementById('val-wind');
    var dirButtons = document.querySelectorAll('[data-wind-dir]');
    var fuelButtons = document.querySelectorAll('[data-fuel]');
    var fuelVal = document.getElementById('val-fuel');
    var forestSelect = document.getElementById('ctrl-forest');
    var contButtons = document.querySelectorAll('[data-continuity]');
    var ladderButtons = document.querySelectorAll('[data-ladder]');
    var slopeButtons = document.querySelectorAll('[data-slope]');

    // Risk UI
    var riskScoreEl = document.getElementById('risk-score');
    var riskBadgeEl = document.getElementById('risk-badge');
    var riskNeedleEl = document.getElementById('risk-needle');
    var riskMarkerEl = document.getElementById('risk-bar-marker');
    var riskExplEl = document.getElementById('risk-explanations');
    var riskCompareEl = document.getElementById('risk-ab-summary');

    // Canvas & toolbar
    var canvasesWrap = document.getElementById('sim-canvases');
    var panelB = document.getElementById('canvas-panel-b');
    var titleA = document.getElementById('canvas-title-a');
    var titleB = document.getElementById('canvas-title-b');
    var canvasA = document.getElementById('sim-canvas-a');
    var canvasB = document.getElementById('sim-canvas-b');
    var chartCanvas = document.getElementById('sim-chart-canvas');

    var btnIgnite = document.getElementById('btn-sim-ignite');
    var btnToggle = document.getElementById('btn-sim-toggle');
    var btnReset = document.getElementById('btn-sim-reset');
    var btnNewForest = document.getElementById('btn-sim-newmap');
    var speedButtons = document.querySelectorAll('[data-speed]');

    // Stats DOM
    var statStep = document.getElementById('stat-step');
    var statBurned = document.getElementById('stat-burned');
    var statSurface = document.getElementById('stat-surface');
    var statCrown = document.getElementById('stat-crown');
    var statSpeed = document.getElementById('stat-speed');
    var conclusionBox = document.getElementById('sim-conclusion');
    var conclusionText = document.getElementById('sim-conclusion-text');
    var takeawayBox = document.getElementById('sim-takeaway');

    // Đọc query string ?mode=ab&preset=ladder
    function applyQueryString() {
      var search = window.location.search || '';
      if (!search) return;
      var query = {};
      search.replace(/^\?/, '').split('&').forEach(function (pair) {
        if (!pair) return;
        var kv = pair.split('=');
        query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
      });
      if (query.preset) {
        for (var i = 0; i < presets.length; i += 1) {
          if (presets[i].id === query.preset) {
            loadPreset(presets[i].id);
            return;
          }
        }
      }
      if (query.mode === 'ab') {
        setMode('ab');
      }
    }

    function stopSimulation() {
      appState.running = false;
      if (btnToggle) {
        btnToggle.textContent = 'Bắt đầu';
      }
    }

    function formatVarValue(key, val) {
      if (key === 'temp') return val + '°C';
      if (key === 'humidity') return val + '%';
      if (key === 'wind') return 'Gió ' + WIND_LABELS[val].toLowerCase();
      if (key === 'fuelMoisture') return 'Lá/cỏ ' + FUEL_LABELS[val].toLowerCase();
      if (key === 'continuity') return 'Lớp phủ ' + CONT_LABELS[val].toLowerCase();
      if (key === 'ladder') return val ? 'Có thang nhiên liệu' : 'Không có thang nhiên liệu';
      return String(val);
    }

    function getDiffLabel(key) {
      var names = {
        temp: 'nhiệt độ không khí',
        humidity: 'độ ẩm không khí',
        wind: 'mức gió',
        fuelMoisture: 'tình trạng lớp lá/cỏ',
        ladder: 'thang nhiên liệu',
        continuity: 'mức độ liên tục của lớp phủ'
      };
      return names[key] || key;
    }

    // Đồng bộ khóa thông số dùng chung giữa A và B
    function syncSharedFromA() {
      if (appState.mode !== 'ab') return;
      var keepB = appState.paramsB[appState.diffKey];
      appState.paramsB = cloneParams(appState.paramsA);
      appState.paramsB[appState.diffKey] = keepB;
    }

    function applyParamsToSims(regenerateTopology) {
      syncSharedFromA();
      simA.updateParams(appState.paramsA, regenerateTopology);
      simB.updateParams(appState.paramsB, regenerateTopology);
      renderAll();
    }

    function updateLocksUI() {
      var lockBadges = document.querySelectorAll('[data-lock-for]');
      var isAB = appState.mode === 'ab';
      for (var i = 0; i < lockBadges.length; i += 1) {
        var key = lockBadges[i].getAttribute('data-lock-for');
        var isLocked = isAB && key !== appState.diffKey;
        lockBadges[i].hidden = !isLocked;
      }

      // Vô hiệu hóa control bên cột trái nếu chính nó đang là biến khác nhau trong A/B
      var disableMap = {
        temp: [tempSlider],
        humidity: [humSlider],
        wind: windButtons,
        fuelMoisture: fuelButtons,
        continuity: contButtons,
        ladder: ladderButtons
      };
      Object.keys(disableMap).forEach(function (k) {
        var els = disableMap[k];
        var shouldDisable = isAB && k === appState.diffKey;
        for (var j = 0; j < els.length; j += 1) {
          els[j].disabled = shouldDisable;
        }
      });
    }

    // Render bộ điều khiển riêng cho biến A vs B
    function renderABVariantControls() {
      if (!abVariantContainer) return;
      if (appState.mode !== 'ab') {
        abVariantContainer.innerHTML = '';
        return;
      }

      var key = appState.diffKey;
      function buildSlot(which, currentVal) {
        var html = '<div class="ab-slot"><div class="ab-slot__label">Tình huống ' + which + '</div>';
        if (key === 'temp') {
          html += '<label for="ab-temp-' + which + '" class="sr-only">Nhiệt độ ' + which + '</label>' +
            '<input id="ab-temp-' + which + '" type="range" min="15" max="42" step="1" value="' + currentVal + '" data-ab-slot="' + which + '">' +
            '<div><strong>' + currentVal + '°C</strong></div>';
        } else if (key === 'humidity') {
          html += '<label for="ab-hum-' + which + '" class="sr-only">Độ ẩm ' + which + '</label>' +
            '<input id="ab-hum-' + which + '" type="range" min="15" max="95" step="1" value="' + currentVal + '" data-ab-slot="' + which + '">' +
            '<div><strong>' + currentVal + '%</strong></div>';
        } else if (key === 'wind') {
          html += '<div class="seg-group">';
          for (var w = 0; w < WIND_LABELS.length; w += 1) {
            html += '<button type="button" class="seg-btn" data-ab-slot="' + which + '" data-ab-val="' + w + '" aria-pressed="' + (currentVal === w) + '">' + WIND_LABELS[w] + '</button>';
          }
          html += '</div>';
        } else if (key === 'fuelMoisture') {
          html += '<div class="seg-group seg-group--3">';
          for (var f = 0; f < FUEL_LABELS.length; f += 1) {
            html += '<button type="button" class="seg-btn" data-ab-slot="' + which + '" data-ab-val="' + f + '" aria-pressed="' + (currentVal === f) + '">' + FUEL_LABELS[f] + '</button>';
          }
          html += '</div>';
        } else if (key === 'continuity') {
          html += '<div class="seg-group seg-group--3">';
          for (var c = 0; c < CONT_LABELS.length; c += 1) {
            html += '<button type="button" class="seg-btn" data-ab-slot="' + which + '" data-ab-val="' + c + '" aria-pressed="' + (currentVal === c) + '">' + CONT_LABELS[c] + '</button>';
          }
          html += '</div>';
        } else if (key === 'ladder') {
          html += '<div class="seg-group seg-group--2">' +
            '<button type="button" class="seg-btn" data-ab-slot="' + which + '" data-ab-val="false" aria-pressed="' + (!currentVal) + '">Không</button>' +
            '<button type="button" class="seg-btn" data-ab-slot="' + which + '" data-ab-val="true" aria-pressed="' + (Boolean(currentVal)) + '">Có</button>' +
            '</div>';
        }
        html += '</div>';
        return html;
      }

      abVariantContainer.innerHTML = buildSlot('A', appState.paramsA[key]) + buildSlot('B', appState.paramsB[key]);

      // Gắn sự kiện thay đổi A hoặc B
      var inputs = abVariantContainer.querySelectorAll('input[data-ab-slot]');
      for (var i = 0; i < inputs.length; i += 1) {
        inputs[i].addEventListener('input', function () {
          var slot = this.getAttribute('data-ab-slot');
          var val = Number(this.value);
          appState.activePresetId = null;
          updatePresetButtons();
          if (slot === 'A') appState.paramsA[key] = val;
          else appState.paramsB[key] = val;
          this.nextElementSibling.innerHTML = '<strong>' + formatVarValue(key, val) + '</strong>';
          applyParamsToSims(false);
        });
      }

      var btns = abVariantContainer.querySelectorAll('button[data-ab-slot]');
      for (var j = 0; j < btns.length; j += 1) {
        btns[j].addEventListener('click', function () {
          var slot = this.getAttribute('data-ab-slot');
          var raw = this.getAttribute('data-ab-val');
          var val = raw === 'true' ? true : (raw === 'false' ? false : Number(raw));
          appState.activePresetId = null;
          updatePresetButtons();
          if (slot === 'A') appState.paramsA[key] = val;
          else appState.paramsB[key] = val;

          stopSimulation();
          simA.resetFireStateOnly();
          simB.resetFireStateOnly();
          renderABVariantControls();
          applyParamsToSims(key === 'continuity' || key === 'ladder');
        });
      }
    }

    function syncControlValuesToUI() {
      var p = appState.paramsA;
      if (tempSlider) tempSlider.value = String(p.temp);
      if (tempVal) tempVal.textContent = p.temp + '°C';
      if (humSlider) humSlider.value = String(p.humidity);
      if (humVal) humVal.textContent = p.humidity + '%';

      for (var i = 0; i < windButtons.length; i += 1) {
        var w = Number(windButtons[i].getAttribute('data-wind'));
        windButtons[i].setAttribute('aria-pressed', w === p.wind ? 'true' : 'false');
      }
      if (windVal) windVal.textContent = WIND_LABELS[p.wind];

      for (var j = 0; j < dirButtons.length; j += 1) {
        var d = dirButtons[j].getAttribute('data-wind-dir');
        dirButtons[j].setAttribute('aria-pressed', d === p.windDir ? 'true' : 'false');
      }

      for (var k = 0; k < fuelButtons.length; k += 1) {
        var f = Number(fuelButtons[k].getAttribute('data-fuel'));
        fuelButtons[k].setAttribute('aria-pressed', f === p.fuelMoisture ? 'true' : 'false');
      }
      if (fuelVal) fuelVal.textContent = FUEL_LABELS[p.fuelMoisture];

      if (forestSelect) forestSelect.value = p.forestType;

      for (var m = 0; m < contButtons.length; m += 1) {
        var c = Number(contButtons[m].getAttribute('data-continuity'));
        contButtons[m].setAttribute('aria-pressed', c === p.continuity ? 'true' : 'false');
      }

      for (var n = 0; n < ladderButtons.length; n += 1) {
        var lad = ladderButtons[n].getAttribute('data-ladder') === 'true';
        ladderButtons[n].setAttribute('aria-pressed', lad === p.ladder ? 'true' : 'false');
      }

      for (var q = 0; q < slopeButtons.length; q += 1) {
        var sl = slopeButtons[q].getAttribute('data-slope');
        slopeButtons[q].setAttribute('aria-pressed', sl === p.slope ? 'true' : 'false');
      }

      updateLocksUI();
      renderABVariantControls();
    }

    function updateRiskUI() {
      var rA = calculateRisk(appState.paramsA);
      if (riskScoreEl) riskScoreEl.textContent = rA.score + ' / 100';
      if (riskBadgeEl) {
        riskBadgeEl.textContent = rA.label;
        riskBadgeEl.style.backgroundColor = rA.badgeBg;
        riskBadgeEl.style.color = rA.badgeColor;
      }
      if (riskNeedleEl) {
        // -90deg (score 0) -> +90deg (score 100)
        var angle = -90 + (rA.score / 100) * 180;
        riskNeedleEl.setAttribute('transform', 'rotate(' + angle.toFixed(1) + ' 60 60)');
      }
      if (riskMarkerEl) {
        riskMarkerEl.style.left = rA.score + '%';
      }
      if (riskExplEl) {
        riskExplEl.innerHTML = '';
        for (var i = 0; i < rA.explanations.length; i += 1) {
          var li = document.createElement('li');
          li.textContent = rA.explanations[i];
          riskExplEl.appendChild(li);
        }
      }
      if (riskCompareEl) {
        if (appState.mode === 'ab') {
          var rB = calculateRisk(appState.paramsB);
          riskCompareEl.hidden = false;
          riskCompareEl.innerHTML =
            '<strong>So sánh chỉ số nguy cơ:</strong> Tình huống A: <strong>' + rA.score + '/100</strong> (' + rA.label + ') · Tình huống B: <strong>' + rB.score + '/100</strong> (' + rB.label + ').';
        } else {
          riskCompareEl.hidden = true;
        }
      }
    }

    function renderChart() {
      if (!chartCanvas) return;
      var ctx = chartCanvas.getContext('2d');
      if (!ctx) return;

      var dpr = window.devicePixelRatio || 1;
      var cssW = chartCanvas.clientWidth || 500;
      var cssH = 170;
      if (chartCanvas.width !== Math.round(cssW * dpr) || chartCanvas.height !== Math.round(cssH * dpr)) {
        chartCanvas.width = Math.round(cssW * dpr);
        chartCanvas.height = Math.round(cssH * dpr);
        chartCanvas.style.height = cssH + 'px';
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      var pad = { left: 40, right: 16, top: 14, bottom: 26 };
      var plotW = cssW - pad.left - pad.right;
      var plotH = cssH - pad.top - pad.bottom;

      // Lưới ngang 0%, 50%, 100%
      ctx.strokeStyle = '#D5DBD5';
      ctx.lineWidth = 1;
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#5B6660';
      [0, 50, 100].forEach(function (pct) {
        var y = pad.top + plotH * (1 - pct / 100);
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();
        ctx.fillText(pct + '%', 6, y + 4);
      });

      var maxSteps = Math.max(20, simA.stepCount, appState.mode === 'ab' ? simB.stepCount : 0);

      function drawSeries(history, color) {
        if (!history || history.length === 0) return;
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        for (var i = 0; i < history.length; i += 1) {
          var x = pad.left + (history[i].step / maxSteps) * plotW;
          var y = pad.top + plotH * (1 - history[i].burnedPct / 100);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      drawSeries(simA.history, '#1F4632');
      if (appState.mode === 'ab') {
        drawSeries(simB.history, '#C8572B');
      }

      ctx.fillStyle = '#1E2A23';
      ctx.fillText('Bước 0', pad.left, cssH - 6);
      ctx.fillText('Bước ' + maxSteps, pad.left + plotW - 46, cssH - 6);

      // Chú thích đường
      ctx.fillStyle = '#1F4632';
      ctx.fillRect(pad.left + 8, pad.top + 4, 12, 3);
      ctx.fillText(appState.mode === 'ab' ? 'Tình huống A' : '% diện tích cháy', pad.left + 26, pad.top + 9);
      if (appState.mode === 'ab') {
        ctx.fillStyle = '#C8572B';
        ctx.fillRect(pad.left + 125, pad.top + 4, 12, 3);
        ctx.fillText('Tình huống B', pad.left + 143, pad.top + 9);
      }

      ctx.restore();
    }

    function updateStatsAndConclusion() {
      if (appState.mode === 'single') {
        if (statStep) statStep.textContent = String(simA.stepCount);
        if (statBurned) statBurned.textContent = simA.getBurnedPercent() + '%';
        if (statSurface) statSurface.textContent = String(simA.activeSurface);
        if (statCrown) statCrown.textContent = simA.activeCrown + ' (tổng ' + simA.crownEventsTotal + ')';
        if (statSpeed) statSpeed.textContent = simA.getSpreadSpeed() + ' ô/bước';
      } else {
        if (statStep) statStep.textContent = String(Math.max(simA.stepCount, simB.stepCount));
        if (statBurned) statBurned.textContent = 'A: ' + simA.getBurnedPercent() + '% · B: ' + simB.getBurnedPercent() + '%';
        if (statSurface) statSurface.textContent = 'A: ' + simA.activeSurface + ' · B: ' + simB.activeSurface;
        if (statCrown) statCrown.textContent = 'A: ' + simA.crownEventsTotal + ' · B: ' + simB.crownEventsTotal;
        if (statSpeed) statSpeed.textContent = 'A: ' + simA.getSpreadSpeed() + ' · B: ' + simB.getSpreadSpeed();
      }

      // Cập nhật kết luận tự động
      if (!conclusionBox || !conclusionText) return;
      var hasStarted = simA.burnedTotal > 0 || (appState.mode === 'ab' && simB.burnedTotal > 0);
      if (!hasStarted) {
        conclusionText.textContent = 'Bấm "Châm lửa" hoặc chạm trực tiếp lên bản đồ rừng rồi chọn "Bắt đầu" để quan sát diễn biến.';
        return;
      }

      if (appState.mode === 'single') {
        var pct = simA.getBurnedPercent();
        var crownMsg = simA.crownEventsTotal > 0
          ? 'Đã có ' + simA.crownEventsTotal + ' ô cây bị cháy tán' + (appState.paramsA.ladder ? ' nhờ cầu nối từ thang nhiên liệu.' : ' do gió mạnh và vật liệu rất khô.')
          : 'Đám cháy giữ ở lớp vật liệu mặt đất, chưa ghi nhận cháy tán.';
        conclusionText.textContent =
          'Sau ' + simA.stepCount + ' bước thời gian, lửa đã cháy ' + pct + '% diện tích có vật liệu. ' + crownMsg;
      } else {
        var pctA = simA.getBurnedPercent();
        var pctB = simB.getBurnedPercent();
        var valA = formatVarValue(appState.diffKey, appState.paramsA[appState.diffKey]);
        var valB = formatVarValue(appState.diffKey, appState.paramsB[appState.diffKey]);
        var stepEnd = Math.max(simA.stepCount, simB.stepCount);
        var crownDiff = '';
        if (simA.crownEventsTotal > 0 || simB.crownEventsTotal > 0) {
          crownDiff = ' Số ô cây chuyển sang cháy tán ở A là ' + simA.crownEventsTotal + ' ô so với ' + simB.crownEventsTotal + ' ô ở B.';
        }
        conclusionText.textContent =
          'Hai tình huống chỉ khác ' + getDiffLabel(appState.diffKey) +
          '. Ở B (' + valB + '), lửa cháy ' + pctB + '% diện tích sau ' + stepEnd +
          ' bước, so với ' + pctA + '% ở A (' + valA + ').' + crownDiff;
      }
    }

    function updateTakeawayBox() {
      if (!takeawayBox) return;
      var activePreset = null;
      for (var i = 0; i < presets.length; i += 1) {
        if (presets[i].id === appState.activePresetId) {
          activePreset = presets[i];
          break;
        }
      }
      if (activePreset && appState.mode === 'ab') {
        takeawayBox.hidden = false;
        takeawayBox.innerHTML =
          '<p class="note-box__title">Bạn thấy gì? — ' + activePreset.label + '</p>' +
          '<p>' + activePreset.takeaway + '</p>';
      } else {
        takeawayBox.hidden = true;
      }
    }

    function renderAll() {
      if (titleA) {
        titleA.textContent = appState.mode === 'ab'
          ? 'Tình huống A · ' + formatVarValue(appState.diffKey, appState.paramsA[appState.diffKey])
          : 'Bản đồ khu rừng mô phỏng (' + (SIM_PARAMS.forestProps[appState.paramsA.forestType].name) + ')';
      }
      if (titleB) {
        titleB.textContent = 'Tình huống B · ' + formatVarValue(appState.diffKey, appState.paramsB[appState.diffKey]);
      }

      simA.renderToCanvas(canvasA, appState.tickPhase, reducedMotion);
      if (appState.mode === 'ab') {
        simB.renderToCanvas(canvasB, appState.tickPhase, reducedMotion);
      }
      updateRiskUI();
      renderChart();
      updateStatsAndConclusion();
      updateTakeawayBox();
    }

    function setMode(mode) {
      stopSimulation();
      appState.mode = mode === 'ab' ? 'ab' : 'single';
      if (btnModeSingle) btnModeSingle.setAttribute('aria-pressed', appState.mode === 'single' ? 'true' : 'false');
      if (btnModeAB) btnModeAB.setAttribute('aria-pressed', appState.mode === 'ab' ? 'true' : 'false');
      if (abControlsBox) abControlsBox.hidden = appState.mode !== 'ab';
      if (panelB) panelB.hidden = appState.mode !== 'ab';
      if (canvasesWrap) canvasesWrap.classList.toggle('is-ab', appState.mode === 'ab');

      if (appState.mode === 'ab') {
        syncSharedFromA();
        simB.updateParams(appState.paramsB, true);
      }
      simA.resetFireStateOnly();
      simB.resetFireStateOnly();
      syncControlValuesToUI();
      renderAll();
    }

    function updatePresetButtons() {
      if (!presetBar) return;
      var btns = presetBar.querySelectorAll('.preset-btn');
      for (var i = 0; i < btns.length; i += 1) {
        var pid = btns[i].getAttribute('data-preset-id');
        btns[i].classList.toggle('is-active', pid === appState.activePresetId);
      }
    }

    function loadPreset(presetId) {
      var preset = null;
      for (var i = 0; i < presets.length; i += 1) {
        if (presets[i].id === presetId) {
          preset = presets[i];
          break;
        }
      }
      if (!preset) return;

      stopSimulation();
      appState.activePresetId = preset.id;
      appState.mode = 'ab';
      appState.diffKey = preset.diffKey;
      appState.paramsA = cloneParams(preset.shared);
      appState.paramsB = cloneParams(preset.shared);
      appState.paramsA[preset.diffKey] = preset.valueA;
      appState.paramsB[preset.diffKey] = preset.valueB;

      if (diffSelect) diffSelect.value = preset.diffKey;
      if (presetNote) presetNote.textContent = preset.badge + ' · ' + preset.note;
      if (btnModeSingle) btnModeSingle.setAttribute('aria-pressed', 'false');
      if (btnModeAB) btnModeAB.setAttribute('aria-pressed', 'true');
      if (abControlsBox) abControlsBox.hidden = false;
      if (panelB) panelB.hidden = false;
      if (canvasesWrap) canvasesWrap.classList.add('is-ab');

      simA.params = cloneParams(appState.paramsA);
      simB.params = cloneParams(appState.paramsB);
      simA.generateMap();
      simB.generateMap();

      // Tự động châm lửa tại điểm chuẩn của bản đồ để người học chỉ việc bấm Bắt đầu (hoặc tự chạy)
      var cx = Math.floor(simA.cols * 0.28);
      var cy = Math.floor(simA.rows * 0.5);
      simA.igniteAt(cx, cy);
      simB.igniteAt(cx, cy);

      updatePresetButtons();
      syncControlValuesToUI();
      renderAll();
    }

    // Dựng thanh nút 5 kịch bản mẫu
    if (presetBar) {
      presets.forEach(function (preset) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preset-btn';
        btn.setAttribute('data-preset-id', preset.id);
        btn.textContent = preset.label;
        btn.addEventListener('click', function () {
          loadPreset(preset.id);
        });
        presetBar.appendChild(btn);
      });
    }

    // Chuyển đổi Single / A-B
    if (btnModeSingle) btnModeSingle.addEventListener('click', function () {
      appState.activePresetId = null;
      updatePresetButtons();
      if (presetNote) presetNote.textContent = 'Chế độ mô phỏng đơn: thay đổi tự do các thông số và quan sát đám cháy.';
      setMode('single');
    });
    if (btnModeAB) btnModeAB.addEventListener('click', function () {
      setMode('ab');
    });

    if (diffSelect) {
      diffSelect.addEventListener('change', function () {
        appState.diffKey = this.value;
        appState.activePresetId = null;
        updatePresetButtons();
        stopSimulation();
        syncSharedFromA();
        // Tạo độ lệch mặc định dễ thấy khi người dùng tự chọn biến so sánh mới
        if (appState.diffKey === 'wind') { appState.paramsA.wind = 1; appState.paramsB.wind = 3; }
        else if (appState.diffKey === 'fuelMoisture') { appState.paramsA.fuelMoisture = 0; appState.paramsB.fuelMoisture = 2; }
        else if (appState.diffKey === 'continuity') { appState.paramsA.continuity = 0; appState.paramsB.continuity = 2; }
        else if (appState.diffKey === 'ladder') { appState.paramsA.ladder = false; appState.paramsB.ladder = true; }
        else if (appState.diffKey === 'humidity') { appState.paramsA.humidity = 80; appState.paramsB.humidity = 30; }
        else if (appState.diffKey === 'temp') { appState.paramsA.temp = 24; appState.paramsB.temp = 40; }

        simA.updateParams(appState.paramsA, true);
        simB.updateParams(appState.paramsB, true);
        simA.resetFireStateOnly();
        simB.resetFireStateOnly();
        syncControlValuesToUI();
        renderAll();
      });
    }

    // Sự kiện 4 thông số chính
    function onCommonParamChanged(regenerate) {
      appState.activePresetId = null;
      updatePresetButtons();
      applyParamsToSims(regenerate);
    }

    if (tempSlider) {
      tempSlider.addEventListener('input', function () {
        appState.paramsA.temp = Number(this.value);
        if (tempVal) tempVal.textContent = this.value + '°C';
        onCommonParamChanged(false);
      });
    }

    if (humSlider) {
      humSlider.addEventListener('input', function () {
        appState.paramsA.humidity = Number(this.value);
        if (humVal) humVal.textContent = this.value + '%';
        onCommonParamChanged(false);
      });
    }

    for (var wi = 0; wi < windButtons.length; wi += 1) {
      windButtons[wi].addEventListener('click', function () {
        appState.paramsA.wind = Number(this.getAttribute('data-wind'));
        syncControlValuesToUI();
        onCommonParamChanged(false);
      });
    }

    for (var di = 0; di < dirButtons.length; di += 1) {
      dirButtons[di].addEventListener('click', function () {
        appState.paramsA.windDir = this.getAttribute('data-wind-dir');
        syncControlValuesToUI();
        onCommonParamChanged(false);
      });
    }

    for (var fi = 0; fi < fuelButtons.length; fi += 1) {
      fuelButtons[fi].addEventListener('click', function () {
        appState.paramsA.fuelMoisture = Number(this.getAttribute('data-fuel'));
        syncControlValuesToUI();
        onCommonParamChanged(false);
      });
    }

    // Sự kiện 4 tuỳ chọn nâng cao
    if (forestSelect) {
      forestSelect.addEventListener('change', function () {
        appState.paramsA.forestType = this.value;
        onCommonParamChanged(false);
      });
    }

    for (var ci = 0; ci < contButtons.length; ci += 1) {
      contButtons[ci].addEventListener('click', function () {
        stopSimulation();
        appState.paramsA.continuity = Number(this.getAttribute('data-continuity'));
        syncControlValuesToUI();
        onCommonParamChanged(true);
      });
    }

    for (var li = 0; li < ladderButtons.length; li += 1) {
      ladderButtons[li].addEventListener('click', function () {
        appState.paramsA.ladder = this.getAttribute('data-ladder') === 'true';
        syncControlValuesToUI();
        onCommonParamChanged(false);
      });
    }

    for (var si = 0; si < slopeButtons.length; si += 1) {
      slopeButtons[si].addEventListener('click', function () {
        appState.paramsA.slope = this.getAttribute('data-slope');
        syncControlValuesToUI();
        onCommonParamChanged(false);
      });
    }

    // Nút tooltip (i)
    var infoBtns = root.querySelectorAll('.info-tip-btn[data-tip-target]');
    for (var ti = 0; ti < infoBtns.length; ti += 1) {
      infoBtns[ti].addEventListener('click', function () {
        var target = document.getElementById(this.getAttribute('data-tip-target'));
        if (!target) return;
        var nextHidden = !target.hidden;
        target.hidden = nextHidden;
        this.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
      });
    }

    // Nút Châm lửa, Bắt đầu/Tạm dừng, Đặt lại, Tạo rừng mới, Tốc độ
    function igniteCenter() {
      var col = Math.floor(simA.cols * 0.28);
      var row = Math.floor(simA.rows * 0.5);
      simA.igniteAt(col, row);
      if (appState.mode === 'ab') simB.igniteAt(col, row);
      renderAll();
    }

    if (btnIgnite) {
      btnIgnite.addEventListener('click', igniteCenter);
    }

    if (btnToggle) {
      btnToggle.addEventListener('click', function () {
        if (appState.running) {
          stopSimulation();
          renderAll();
          return;
        }
        var hasActiveA = simA.activeSurface > 0 || simA.activeCrown > 0;
        var hasActiveB = appState.mode === 'ab' && (simB.activeSurface > 0 || simB.activeCrown > 0);
        if (!hasActiveA && !hasActiveB) {
          if (simA.stepCount > 0 || simB.stepCount > 0) {
            simA.resetFireStateOnly();
            simB.resetFireStateOnly();
          }
          igniteCenter();
        }
        appState.running = true;
        btnToggle.textContent = 'Tạm dừng';
      });
    }

    if (btnReset) {
      btnReset.addEventListener('click', function () {
        stopSimulation();
        simA.resetFireStateOnly();
        simB.resetFireStateOnly();
        renderAll();
      });
    }

    if (btnNewForest) {
      btnNewForest.addEventListener('click', function () {
        stopSimulation();
        appState.mapSeed = (appState.mapSeed + 137) >>> 0;
        appState.simSeed = (appState.simSeed + 251) >>> 0;
        simA.mapSeed = appState.mapSeed;
        simA.simSeed = appState.simSeed;
        simB.mapSeed = appState.mapSeed;
        simB.simSeed = appState.simSeed;
        simA.generateMap();
        simB.generateMap();
        renderAll();
      });
    }

    for (var sp = 0; sp < speedButtons.length; sp += 1) {
      speedButtons[sp].addEventListener('click', function () {
        appState.speed = Number(this.getAttribute('data-speed')) || 1;
        for (var x = 0; x < speedButtons.length; x += 1) {
          speedButtons[x].setAttribute('aria-pressed', speedButtons[x] === this ? 'true' : 'false');
        }
      });
    }

    // Châm lửa khi bấm/chạm trực tiếp vào Canvas
    function handleCanvasClick(canvas, e) {
      var rect = canvas.getBoundingClientRect();
      var relX = clamp((e.clientX - rect.left) / rect.width, 0, 0.999);
      var relY = clamp((e.clientY - rect.top) / rect.height, 0, 0.999);
      var col = Math.floor(relX * simA.cols);
      var row = Math.floor(relY * simA.rows);
      simA.igniteAt(col, row);
      if (appState.mode === 'ab') simB.igniteAt(col, row);
      renderAll();
    }

    if (canvasA) {
      canvasA.addEventListener('click', function (e) { handleCanvasClick(canvasA, e); });
    }
    if (canvasB) {
      canvasB.addEventListener('click', function (e) { handleCanvasClick(canvasB, e); });
    }

    // Tạm dừng khi ẩn tab trình duyệt (tiết kiệm CPU/pin)
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && appState.running) {
        stopSimulation();
        renderAll();
      }
    });

    // Vòng lặp requestAnimationFrame
    var lastFrame = 0;
    function animationLoop(ts) {
      if (appState.running) {
        var intervalMs = Math.max(45, 220 / appState.speed);
        if (ts - lastFrame >= intervalMs) {
          lastFrame = ts;
          appState.tickPhase += 1;
          var activeA = simA.step();
          var activeB = appState.mode === 'ab' ? simB.step() : false;
          renderAll();
          if (!activeA && !activeB) {
            stopSimulation();
            renderAll();
          }
        }
      }
      window.requestAnimationFrame(animationLoop);
    }

    window.addEventListener('resize', function () {
      renderAll();
    });

    // Khởi tạo trạng thái ban đầu
    syncControlValuesToUI();
    applyQueryString();
    renderAll();
    window.requestAnimationFrame(animationLoop);
  }

  document.addEventListener('DOMContentLoaded', initSimulationPage);
})();
