'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "tw-labor-audit",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "TW",
    "jurisdiction": "TW-National",
    "taxYear": 2027,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2027-12-31",
    "reviewDue": "2027-12-31",
    "authority": "勞動部 (Ministry of Labor)",
    "officialUrl": "https://www.mol.gov.tw/1607/28162/28166/28180/99861/28184/29016/post",
    "checkedAt": "2027-01-01",
    "timeZone": "Asia/Taipei",
    "sources": [
      "勞動部《歷年最低工資／基本工資調整》（115年：114年10月21日勞動條2字第1140148807號公告 NT$29,500／NT$196；116年：115年10月16日勞動條2字第1150148692號公告 NT$30,900／NT$205）",
      "《勞動基準法》第 16、24、32、38、39 條（pcode=N0030001）與施行細則第 24、24-1 條（pcode=N0030002）",
      "《勞工退休金條例》第 12 條（pcode=N0030020）",
      "勞動部 105年12月21日勞動條2字第1050030466號書函（休息日第 9–12h 另加給 2又2/3 倍）及行政院勞工委員會（87）台勞動二字第039675號函（國定假日逾 8h 依第 24 條計給）"
    ],
    "exclusions": [
      "Excludes flexible working hours (2/4/8 weeks), Art. 84-1 special categories, monthly 46h/54h OT caps, force majeure Art. 32(4)/40, old-system severance/pension (LSA Arts. 17/55), and income tax/insurance withholdings."
    ],
    "assumptions": [
      "OT pay defaults to exact statutory fractions (4/3, 5/3, 8/3) with CEIL rounding to whole NTD; 1.34/1.67/2.67 kept as optional practical rounding mode. New-system severance uses MOL 30/12 prorating formula. Inclusive employment dates (effectiveEnd = endDate + 1d) and calendar-year leave overlap table are supplied by the companion TW calendar helper (see R287/R288)."
    ]
  },
  "ruleSets": [
    {
      "id": "tw-labor-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "tw2026"
    },
    {
      "id": "tw-labor-2027",
      "from": "2027-01-01",
      "toExclusive": "2028-01-01",
      "paramsRef": "tw2027"
    }
  ],
  "format": {
    "currency": "TWD",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "CEIL"
  },
  "inputs": [
    {
      "id": "payType",
      "type": "enum",
      "options": [
        "monthly",
        "hourly"
      ],
      "default": "monthly",
      "privacy": "public",
      "required": true
    },
    {
      "id": "monthlyWage",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "36000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "hourlyWage",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "200",
      "privacy": "private",
      "required": true
    },
    {
      "id": "dayType",
      "type": "enum",
      "options": [
        "weekday",
        "restday",
        "holiday"
      ],
      "default": "weekday",
      "privacy": "public",
      "required": true
    },
    {
      "id": "otHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "2400",
      "default": "2",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "multiplierMode",
      "type": "enum",
      "options": [
        "exact",
        "decimal"
      ],
      "default": "exact",
      "privacy": "public",
      "required": true
    },
    {
      "id": "tenureYears",
      "type": "integer",
      "min": "0",
      "max": "80",
      "default": "2",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "tenureMonths",
      "type": "integer",
      "min": "0",
      "max": "11",
      "default": "9",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "tenureDays",
      "type": "integer",
      "min": "0",
      "max": "30",
      "default": "12",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "usedDays",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "500000",
      "default": "7",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "avgMonthlyWage",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "36000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "actualNoticeDays",
      "type": "integer",
      "min": "0",
      "max": "3650",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "tw-default-2026-weekday-2h",
      "kind": "synthetic",
      "values": {
        "payType": "monthly",
        "monthlyWage": "36000",
        "hourlyWage": "200",
        "dayType": "weekday",
        "otHours": "2",
        "multiplierMode": "exact",
        "tenureYears": "2",
        "tenureMonths": "9",
        "tenureDays": "12",
        "usedDays": "7",
        "avgMonthlyWage": "36000",
        "actualNoticeDays": "0"
      }
    },
    {
      "id": "tw-official-48k-weekday-3h",
      "kind": "official",
      "values": {
        "payType": "monthly",
        "monthlyWage": "48000",
        "hourlyWage": "200",
        "dayType": "weekday",
        "otHours": "3",
        "multiplierMode": "exact",
        "tenureYears": "5",
        "tenureMonths": "0",
        "tenureDays": "0",
        "usedDays": "0",
        "avgMonthlyWage": "48000",
        "actualNoticeDays": "0"
      }
    }
  ],
  "params": {
    "tw2026": {
      "minMonthlyWage": "29500",
      "minHourlyWage": "196",
      "maxSeveranceDays30": "4320"
    },
    "tw2027": {
      "minMonthlyWage": "30900",
      "minHourlyWage": "205",
      "maxSeveranceDays30": "4320"
    }
  },
  "nodes": [
    {
      "id": "isHourly",
      "op": "logic.eq",
      "args": [
        "$in.payType",
        {
          "literal": "hourly"
        }
      ]
    },
    {
      "id": "isMonthly",
      "op": "logic.not",
      "args": [
        "$n.isHourly"
      ]
    },
    {
      "id": "minWageThreshold",
      "op": "logic.if",
      "args": [
        "$n.isHourly",
        "$p.minHourlyWage",
        "$p.minMonthlyWage"
      ]
    },
    {
      "id": "activeWage",
      "op": "logic.if",
      "args": [
        "$n.isHourly",
        "$in.hourlyWage",
        "$in.monthlyWage"
      ]
    },
    {
      "id": "wagePositive",
      "op": "logic.gt",
      "args": [
        "$n.activeWage",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "wageBelowMinRaw",
      "op": "logic.lt",
      "args": [
        "$n.activeWage",
        "$n.minWageThreshold"
      ]
    },
    {
      "id": "belowMinimum",
      "op": "logic.and",
      "args": [
        "$n.wagePositive",
        "$n.wageBelowMinRaw"
      ]
    },
    {
      "id": "minWageCompliant",
      "op": "logic.not",
      "args": [
        "$n.belowMinimum"
      ]
    },
    {
      "id": "hourlyNum",
      "op": "logic.if",
      "args": [
        "$n.isHourly",
        "$in.hourlyWage",
        "$in.monthlyWage"
      ]
    },
    {
      "id": "hourlyDen",
      "op": "logic.if",
      "args": [
        "$n.isHourly",
        {
          "int": "1"
        },
        {
          "int": "240"
        }
      ]
    },
    {
      "id": "hourlyTimes8",
      "op": "math.mul",
      "args": [
        "$in.hourlyWage",
        {
          "int": "8"
        }
      ]
    },
    {
      "id": "dailyNum",
      "op": "logic.if",
      "args": [
        "$n.isHourly",
        "$n.hourlyTimes8",
        "$in.monthlyWage"
      ]
    },
    {
      "id": "dailyDen",
      "op": "logic.if",
      "args": [
        "$n.isHourly",
        {
          "int": "1"
        },
        {
          "int": "30"
        }
      ]
    },
    {
      "id": "hourlyRateCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.hourlyNum",
        {
          "int": "100"
        },
        "$n.hourlyDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "dailyRateCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.dailyNum",
        {
          "int": "100"
        },
        "$n.dailyDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isExact",
      "op": "logic.eq",
      "args": [
        "$in.multiplierMode",
        {
          "literal": "exact"
        }
      ]
    },
    {
      "id": "m1",
      "op": "logic.if",
      "args": [
        "$n.isExact",
        {
          "int": "400"
        },
        {
          "int": "402"
        }
      ]
    },
    {
      "id": "m2",
      "op": "logic.if",
      "args": [
        "$n.isExact",
        {
          "int": "500"
        },
        {
          "int": "501"
        }
      ]
    },
    {
      "id": "m3",
      "op": "logic.if",
      "args": [
        "$n.isExact",
        {
          "int": "800"
        },
        {
          "int": "801"
        }
      ]
    },
    {
      "id": "isRestday",
      "op": "logic.eq",
      "args": [
        "$in.dayType",
        {
          "literal": "restday"
        }
      ]
    },
    {
      "id": "isHoliday",
      "op": "logic.eq",
      "args": [
        "$in.dayType",
        {
          "literal": "holiday"
        }
      ]
    },
    {
      "id": "hasHours",
      "op": "logic.gt",
      "args": [
        "$in.otHours",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "h1Cap200",
      "op": "math.min",
      "args": [
        "$in.otHours",
        {
          "int": "200"
        }
      ]
    },
    {
      "id": "hRem2",
      "op": "math.sub",
      "args": [
        "$in.otHours",
        {
          "int": "200"
        }
      ]
    },
    {
      "id": "hGt2",
      "op": "math.max",
      "args": [
        "$n.hRem2",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hRem8",
      "op": "math.sub",
      "args": [
        "$in.otHours",
        {
          "int": "800"
        }
      ]
    },
    {
      "id": "hGt8",
      "op": "math.max",
      "args": [
        "$n.hRem8",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hRem10",
      "op": "math.sub",
      "args": [
        "$in.otHours",
        {
          "int": "1000"
        }
      ]
    },
    {
      "id": "hGt10",
      "op": "math.max",
      "args": [
        "$n.hRem10",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "wdUnits1",
      "op": "math.mul",
      "args": [
        "$n.h1Cap200",
        "$n.m1"
      ]
    },
    {
      "id": "wdUnits2",
      "op": "math.mul",
      "args": [
        "$n.hGt2",
        "$n.m2"
      ]
    },
    {
      "id": "wdUnits",
      "op": "math.add",
      "args": [
        "$n.wdUnits1",
        "$n.wdUnits2"
      ]
    },
    {
      "id": "rdH2",
      "op": "math.min",
      "args": [
        "$n.hGt2",
        {
          "int": "600"
        }
      ]
    },
    {
      "id": "rdUnits1",
      "op": "math.mul",
      "args": [
        "$n.h1Cap200",
        "$n.m1"
      ]
    },
    {
      "id": "rdUnits2",
      "op": "math.mul",
      "args": [
        "$n.rdH2",
        "$n.m2"
      ]
    },
    {
      "id": "rdUnits3",
      "op": "math.mul",
      "args": [
        "$n.hGt8",
        "$n.m3"
      ]
    },
    {
      "id": "rdUnits12",
      "op": "math.add",
      "args": [
        "$n.rdUnits1",
        "$n.rdUnits2"
      ]
    },
    {
      "id": "rdUnits",
      "op": "math.add",
      "args": [
        "$n.rdUnits12",
        "$n.rdUnits3"
      ]
    },
    {
      "id": "holMonthlyBase",
      "op": "logic.if",
      "args": [
        "$n.hasHours",
        {
          "int": "240000"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "holHWithin8",
      "op": "math.min",
      "args": [
        "$in.otHours",
        {
          "int": "800"
        }
      ]
    },
    {
      "id": "holHourlyBase",
      "op": "math.mul",
      "args": [
        "$n.holHWithin8",
        {
          "int": "600"
        }
      ]
    },
    {
      "id": "holBase",
      "op": "logic.if",
      "args": [
        "$n.isMonthly",
        "$n.holMonthlyBase",
        "$n.holHourlyBase"
      ]
    },
    {
      "id": "holH9_10",
      "op": "math.min",
      "args": [
        "$n.hGt8",
        {
          "int": "200"
        }
      ]
    },
    {
      "id": "holUnits1",
      "op": "math.mul",
      "args": [
        "$n.holH9_10",
        "$n.m1"
      ]
    },
    {
      "id": "holUnits2",
      "op": "math.mul",
      "args": [
        "$n.hGt10",
        "$n.m2"
      ]
    },
    {
      "id": "holUnits12",
      "op": "math.add",
      "args": [
        "$n.holUnits1",
        "$n.holUnits2"
      ]
    },
    {
      "id": "holUnits",
      "op": "math.add",
      "args": [
        "$n.holBase",
        "$n.holUnits12"
      ]
    },
    {
      "id": "rdOrWdUnits",
      "op": "logic.if",
      "args": [
        "$n.isRestday",
        "$n.rdUnits",
        "$n.wdUnits"
      ]
    },
    {
      "id": "otUnits",
      "op": "logic.if",
      "args": [
        "$n.isHoliday",
        "$n.holUnits",
        "$n.rdOrWdUnits"
      ]
    },
    {
      "id": "otRawNum",
      "op": "math.mul",
      "args": [
        "$n.hourlyNum",
        "$n.otUnits"
      ]
    },
    {
      "id": "otRawDen",
      "op": "math.mul",
      "args": [
        "$n.hourlyDen",
        {
          "int": "30000"
        }
      ]
    },
    {
      "id": "otPayTwd",
      "op": "math.divRound",
      "args": [
        "$n.otRawNum",
        "$n.otRawDen"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "wdOver4",
      "op": "logic.gt",
      "args": [
        "$in.otHours",
        {
          "int": "400"
        }
      ]
    },
    {
      "id": "otherOver12",
      "op": "logic.gt",
      "args": [
        "$in.otHours",
        {
          "int": "1200"
        }
      ]
    },
    {
      "id": "isRestOrHol",
      "op": "logic.or",
      "args": [
        "$n.isRestday",
        "$n.isHoliday"
      ]
    },
    {
      "id": "exceedsDailyLimit",
      "op": "logic.if",
      "args": [
        "$n.isRestOrHol",
        "$n.otherOver12",
        "$n.wdOver4"
      ]
    },
    {
      "id": "yGe1",
      "op": "logic.gte",
      "args": [
        "$in.tenureYears",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "mGe6",
      "op": "logic.gte",
      "args": [
        "$in.tenureMonths",
        {
          "int": "6"
        }
      ]
    },
    {
      "id": "has6m",
      "op": "logic.or",
      "args": [
        "$n.yGe1",
        "$n.mGe6"
      ]
    },
    {
      "id": "has2y",
      "op": "logic.gte",
      "args": [
        "$in.tenureYears",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "yGe3",
      "op": "logic.gte",
      "args": [
        "$in.tenureYears",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "yGe4",
      "op": "logic.gte",
      "args": [
        "$in.tenureYears",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "yGe5",
      "op": "logic.gte",
      "args": [
        "$in.tenureYears",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "yGe10",
      "op": "logic.gte",
      "args": [
        "$in.tenureYears",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "alCum05",
      "op": "logic.if",
      "args": [
        "$n.has6m",
        {
          "int": "3"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "alCum1",
      "op": "logic.if",
      "args": [
        "$n.yGe1",
        {
          "int": "7"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "alCum2",
      "op": "logic.if",
      "args": [
        "$n.has2y",
        {
          "int": "10"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "alCum3",
      "op": "logic.if",
      "args": [
        "$n.yGe3",
        {
          "int": "14"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "alCum4",
      "op": "logic.if",
      "args": [
        "$n.yGe4",
        {
          "int": "14"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "yMinus4",
      "op": "math.sub",
      "args": [
        "$in.tenureYears",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "y5_9Pos",
      "op": "math.max",
      "args": [
        "$n.yMinus4",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "y5_9Cnt",
      "op": "math.min",
      "args": [
        "$n.y5_9Pos",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "alCum5_9",
      "op": "math.mul",
      "args": [
        "$n.y5_9Cnt",
        {
          "int": "15"
        }
      ]
    },
    {
      "id": "yMinus9",
      "op": "math.sub",
      "args": [
        "$in.tenureYears",
        {
          "int": "9"
        }
      ]
    },
    {
      "id": "y10_24Pos",
      "op": "math.max",
      "args": [
        "$n.yMinus9",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "k10_24",
      "op": "math.min",
      "args": [
        "$n.y10_24Pos",
        {
          "int": "15"
        }
      ]
    },
    {
      "id": "kPlus31",
      "op": "math.add",
      "args": [
        "$n.k10_24",
        {
          "int": "31"
        }
      ]
    },
    {
      "id": "kProd",
      "op": "math.mul",
      "args": [
        "$n.k10_24",
        "$n.kPlus31"
      ]
    },
    {
      "id": "alCum10_24",
      "op": "math.divRound",
      "args": [
        "$n.kProd",
        {
          "int": "2"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "yMinus24",
      "op": "math.sub",
      "args": [
        "$in.tenureYears",
        {
          "int": "24"
        }
      ]
    },
    {
      "id": "y25Pos",
      "op": "math.max",
      "args": [
        "$n.yMinus24",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "alCum25",
      "op": "math.mul",
      "args": [
        "$n.y25Pos",
        {
          "int": "30"
        }
      ]
    },
    {
      "id": "alS1",
      "op": "math.add",
      "args": [
        "$n.alCum05",
        "$n.alCum1"
      ]
    },
    {
      "id": "alS2",
      "op": "math.add",
      "args": [
        "$n.alCum2",
        "$n.alCum3"
      ]
    },
    {
      "id": "alS3",
      "op": "math.add",
      "args": [
        "$n.alCum4",
        "$n.alCum5_9"
      ]
    },
    {
      "id": "alS4",
      "op": "math.add",
      "args": [
        "$n.alCum10_24",
        "$n.alCum25"
      ]
    },
    {
      "id": "alS12",
      "op": "math.add",
      "args": [
        "$n.alS1",
        "$n.alS2"
      ]
    },
    {
      "id": "alS34",
      "op": "math.add",
      "args": [
        "$n.alS3",
        "$n.alS4"
      ]
    },
    {
      "id": "anniversaryTotalDays",
      "op": "math.add",
      "args": [
        "$n.alS12",
        "$n.alS34"
      ]
    },
    {
      "id": "alCur10Raw",
      "op": "math.add",
      "args": [
        "$n.y10_24Pos",
        {
          "int": "15"
        }
      ]
    },
    {
      "id": "alCur10",
      "op": "math.min",
      "args": [
        "$n.alCur10Raw",
        {
          "int": "30"
        }
      ]
    },
    {
      "id": "alCurUnder1",
      "op": "logic.if",
      "args": [
        "$n.mGe6",
        {
          "int": "3"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "alCur1to4a",
      "op": "logic.if",
      "args": [
        "$n.has2y",
        {
          "int": "10"
        },
        {
          "int": "7"
        }
      ]
    },
    {
      "id": "alCur1to4",
      "op": "logic.if",
      "args": [
        "$n.yGe3",
        {
          "int": "14"
        },
        "$n.alCur1to4a"
      ]
    },
    {
      "id": "alCurUnder5",
      "op": "logic.if",
      "args": [
        "$n.yGe1",
        "$n.alCur1to4",
        "$n.alCurUnder1"
      ]
    },
    {
      "id": "alCur5to9",
      "op": "logic.if",
      "args": [
        "$n.yGe5",
        {
          "int": "15"
        },
        "$n.alCurUnder5"
      ]
    },
    {
      "id": "annualLeaveCurrentDays",
      "op": "logic.if",
      "args": [
        "$n.yGe10",
        "$n.alCur10",
        "$n.alCur5to9"
      ]
    },
    {
      "id": "annivTotalCenti",
      "op": "math.mul",
      "args": [
        "$n.anniversaryTotalDays",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "unusedRawCenti",
      "op": "math.sub",
      "args": [
        "$n.annivTotalCenti",
        "$in.usedDays"
      ]
    },
    {
      "id": "unusedDaysCenti",
      "op": "math.max",
      "args": [
        "$n.unusedRawCenti",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "leaveCashNum",
      "op": "math.mul",
      "args": [
        "$n.dailyNum",
        "$n.unusedDaysCenti"
      ]
    },
    {
      "id": "leaveCashDen",
      "op": "math.mul",
      "args": [
        "$n.dailyDen",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "leaveCashOutTwd",
      "op": "math.divRound",
      "args": [
        "$n.leaveCashNum",
        "$n.leaveCashDen"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "y360",
      "op": "math.mul",
      "args": [
        "$in.tenureYears",
        {
          "int": "360"
        }
      ]
    },
    {
      "id": "m30",
      "op": "math.mul",
      "args": [
        "$in.tenureMonths",
        {
          "int": "30"
        }
      ]
    },
    {
      "id": "ym30",
      "op": "math.add",
      "args": [
        "$n.y360",
        "$n.m30"
      ]
    },
    {
      "id": "molDays30",
      "op": "math.add",
      "args": [
        "$n.ym30",
        "$in.tenureDays"
      ]
    },
    {
      "id": "severanceCapped",
      "op": "logic.gt",
      "args": [
        "$n.molDays30",
        "$p.maxSeveranceDays30"
      ]
    },
    {
      "id": "effMolDays30",
      "op": "math.min",
      "args": [
        "$n.molDays30",
        "$p.maxSeveranceDays30"
      ]
    },
    {
      "id": "sevBaseMonths10k",
      "op": "math.mulDivRound",
      "args": [
        "$n.effMolDays30",
        {
          "int": "10000"
        },
        {
          "int": "720"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "severancePayTwd",
      "op": "math.mulDivRound",
      "args": [
        "$in.avgMonthlyWage",
        "$n.effMolDays30",
        {
          "int": "720"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "y12",
      "op": "math.mul",
      "args": [
        "$in.tenureYears",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "totalMonths",
      "op": "math.add",
      "args": [
        "$n.y12",
        "$in.tenureMonths"
      ]
    },
    {
      "id": "mGe3",
      "op": "logic.gte",
      "args": [
        "$n.totalMonths",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "noticeSub1",
      "op": "logic.if",
      "args": [
        "$n.mGe3",
        {
          "int": "10"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "noticeSub2",
      "op": "logic.if",
      "args": [
        "$n.yGe1",
        {
          "int": "20"
        },
        "$n.noticeSub1"
      ]
    },
    {
      "id": "statutoryNoticeDays",
      "op": "logic.if",
      "args": [
        "$n.yGe3",
        {
          "int": "30"
        },
        "$n.noticeSub2"
      ]
    },
    {
      "id": "shortNoticeRaw",
      "op": "math.sub",
      "args": [
        "$n.statutoryNoticeDays",
        "$in.actualNoticeDays"
      ]
    },
    {
      "id": "shortNoticeDays",
      "op": "math.max",
      "args": [
        "$n.shortNoticeRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "noticePayTwd",
      "op": "math.mulDivRound",
      "args": [
        "$in.avgMonthlyWage",
        "$n.shortNoticeDays",
        {
          "int": "30"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "totalSeveranceAndNoticeTwd",
      "op": "math.add",
      "args": [
        "$n.severancePayTwd",
        "$n.noticePayTwd"
      ]
    }
  ],
  "outputs": [
    {
      "id": "minWageThreshold",
      "ref": "$n.minWageThreshold",
      "type": "money"
    },
    {
      "id": "belowMinimum",
      "ref": "$n.belowMinimum",
      "type": "boolean"
    },
    {
      "id": "minWageCompliant",
      "ref": "$n.minWageCompliant",
      "type": "boolean"
    },
    {
      "id": "hourlyRateCents",
      "ref": "$n.hourlyRateCents",
      "type": "integer",
      "scale": 2,
      "unit": "TWD/hr"
    },
    {
      "id": "dailyRateCents",
      "ref": "$n.dailyRateCents",
      "type": "integer",
      "scale": 2,
      "unit": "TWD/day"
    },
    {
      "id": "otPayTwd",
      "ref": "$n.otPayTwd",
      "type": "money"
    },
    {
      "id": "exceedsDailyLimit",
      "ref": "$n.exceedsDailyLimit",
      "type": "boolean"
    },
    {
      "id": "annualLeaveCurrentDays",
      "ref": "$n.annualLeaveCurrentDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "anniversaryTotalDays",
      "ref": "$n.anniversaryTotalDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "unusedDaysCenti",
      "ref": "$n.unusedDaysCenti",
      "type": "integer",
      "scale": 2,
      "unit": "days"
    },
    {
      "id": "leaveCashOutTwd",
      "ref": "$n.leaveCashOutTwd",
      "type": "money"
    },
    {
      "id": "severanceCapped",
      "ref": "$n.severanceCapped",
      "type": "boolean"
    },
    {
      "id": "sevBaseMonths10k",
      "ref": "$n.sevBaseMonths10k",
      "type": "integer",
      "scale": 4,
      "unit": "months"
    },
    {
      "id": "severancePayTwd",
      "ref": "$n.severancePayTwd",
      "type": "money"
    },
    {
      "id": "statutoryNoticeDays",
      "ref": "$n.statutoryNoticeDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "shortNoticeDays",
      "ref": "$n.shortNoticeDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "noticePayTwd",
      "ref": "$n.noticePayTwd",
      "type": "money"
    },
    {
      "id": "totalSeveranceAndNoticeTwd",
      "ref": "$n.totalSeveranceAndNoticeTwd",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "otPayTwd",
          "leaveCashOutTwd",
          "totalSeveranceAndNoticeTwd"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "overtime",
      "leave",
      "severance"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "TW-MINWAGE-2026-PASS",
      "TW-MINWAGE-2027-SWITCH-FAIL",
      "TW-MINWAGE-2027-PASS",
      "TW-OT-WEEKDAY-3H-EXACT",
      "TW-OT-RESTDAY-8H-EXACT",
      "TW-OT-WEEKDAY-2H-DECIMAL",
      "TW-OT-RESTDAY-10H-DECIMAL",
      "TW-OT-HOLIDAY-1H-MONTHLY",
      "TW-OT-HOLIDAY-9H-HOURLY",
      "TW-LEAVE-5Y-15Y-CASHOUT",
      "TW-SEV-14Y-CAPPED-288K",
      "TW-SEV-3Y6M-73500-NOTICE-42K"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
