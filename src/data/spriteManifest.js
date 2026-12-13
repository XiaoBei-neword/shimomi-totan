// ============================================================================
// 《霜见刀谭》紧凑《Inari》风格像素精灵表清单（含主角机身/刀光分色层与青岚师父）
// ============================================================================
export const SPRITE_MANIFEST = {
  "saku": {
    "file": "./assets/sprites/saku_sheet.png",
    "cellW": 96,
    "cellH": 64,
    "anchorX": 0.5,
    "anchorY": 0.90625,
    "anims": {
      "idle": {
        "row": 0,
        "count": 11,
        "fps": 9,
        "loop": true
      },
      "run_start": {
        "row": 1,
        "count": 2,
        "fps": 18,
        "loop": false
      },
      "run_stop": {
        "row": 2,
        "count": 2,
        "fps": 16,
        "loop": false
      },
      "walk": {
        "row": 3,
        "count": 8,
        "fps": 11,
        "loop": true
      },
      "run": {
        "row": 4,
        "count": 6,
        "fps": 14,
        "loop": true
      },
      "skid": {
        "row": 5,
        "count": 3,
        "fps": 16,
        "loop": false
      },
      "jump": {
        "row": 6,
        "count": 3,
        "fps": 16,
        "loop": false
      },
      "apex": {
        "row": 7,
        "count": 2,
        "fps": 10,
        "loop": true
      },
      "fall": {
        "row": 8,
        "count": 2,
        "fps": 12,
        "loop": true
      },
      "land": {
        "row": 9,
        "count": 2,
        "fps": 18,
        "loop": false
      },
      "uppercut": {
        "row": 10,
        "count": 5,
        "fps": 18,
        "loop": false
      },
      "atk1": {
        "row": 11,
        "count": 4,
        "fps": 20,
        "loop": false
      },
      "atk2": {
        "row": 12,
        "count": 3,
        "fps": 20,
        "loop": false
      },
      "atk3": {
        "row": 13,
        "count": 3,
        "fps": 18,
        "loop": false
      },
      "atk4": {
        "row": 14,
        "count": 8,
        "fps": 20,
        "loop": false
      },
      "sheathed_idle": {
        "row": 15,
        "count": 6,
        "fps": 8,
        "loop": true
      },
      "draw_slash": {
        "row": 16,
        "count": 6,
        "fps": 20,
        "loop": false
      },
      "heavy_windup": {
        "row": 17,
        "count": 3,
        "fps": 8,
        "loop": false
      },
      "heavy_slash": {
        "row": 18,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "roll": {
        "row": 19,
        "count": 6,
        "fps": 26,
        "loop": false
      },
      "hurt": {
        "row": 20,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 21,
        "count": 5,
        "fps": 8,
        "loop": false
      }
    }
  },
  "saku_smear": {
    "file": "./assets/sprites/saku_smear_sheet.png",
    "cellW": 96,
    "cellH": 64,
    "anchorX": 0.5,
    "anchorY": 0.90625,
    "anims": {
      "idle": {
        "row": 0,
        "count": 11,
        "fps": 9,
        "loop": true
      },
      "run_start": {
        "row": 1,
        "count": 2,
        "fps": 18,
        "loop": false
      },
      "run_stop": {
        "row": 2,
        "count": 2,
        "fps": 16,
        "loop": false
      },
      "walk": {
        "row": 3,
        "count": 8,
        "fps": 11,
        "loop": true
      },
      "run": {
        "row": 4,
        "count": 6,
        "fps": 14,
        "loop": true
      },
      "skid": {
        "row": 5,
        "count": 3,
        "fps": 16,
        "loop": false
      },
      "jump": {
        "row": 6,
        "count": 3,
        "fps": 16,
        "loop": false
      },
      "apex": {
        "row": 7,
        "count": 2,
        "fps": 10,
        "loop": true
      },
      "fall": {
        "row": 8,
        "count": 2,
        "fps": 12,
        "loop": true
      },
      "land": {
        "row": 9,
        "count": 2,
        "fps": 18,
        "loop": false
      },
      "uppercut": {
        "row": 10,
        "count": 5,
        "fps": 18,
        "loop": false
      },
      "atk1": {
        "row": 11,
        "count": 4,
        "fps": 20,
        "loop": false
      },
      "atk2": {
        "row": 12,
        "count": 3,
        "fps": 20,
        "loop": false
      },
      "atk3": {
        "row": 13,
        "count": 3,
        "fps": 18,
        "loop": false
      },
      "atk4": {
        "row": 14,
        "count": 8,
        "fps": 20,
        "loop": false
      },
      "sheathed_idle": {
        "row": 15,
        "count": 6,
        "fps": 8,
        "loop": true
      },
      "draw_slash": {
        "row": 16,
        "count": 6,
        "fps": 20,
        "loop": false
      },
      "heavy_windup": {
        "row": 17,
        "count": 3,
        "fps": 8,
        "loop": false
      },
      "heavy_slash": {
        "row": 18,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "roll": {
        "row": 19,
        "count": 6,
        "fps": 26,
        "loop": false
      },
      "hurt": {
        "row": 20,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 21,
        "count": 5,
        "fps": 8,
        "loop": false
      }
    }
  },
  "npc_chiyo": {
    "file": "./assets/sprites/npc_chiyo_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_xiaoling": {
    "file": "./assets/sprites/npc_xiaoling_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_tokuro": {
    "file": "./assets/sprites/npc_tokuro_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_apprentice": {
    "file": "./assets/sprites/npc_apprentice_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_painter": {
    "file": "./assets/sprites/npc_painter_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_elder": {
    "file": "./assets/sprites/npc_elder_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_ferryman": {
    "file": "./assets/sprites/npc_ferryman_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "npc_master": {
    "file": "./assets/sprites/npc_master_sheet.png",
    "cellW": 48,
    "cellH": 48,
    "anchorX": 0.5,
    "anchorY": 0.91667,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      }
    }
  },
  "enemy_grunt": {
    "file": "./assets/sprites/enemy_grunt_sheet.png",
    "cellW": 80,
    "cellH": 56,
    "anchorX": 0.5,
    "anchorY": 0.92857,
    "anims": {
      "idle": {
        "row": 0,
        "count": 4,
        "fps": 7,
        "loop": true
      },
      "run": {
        "row": 1,
        "count": 6,
        "fps": 12,
        "loop": true
      },
      "windup": {
        "row": 2,
        "count": 3,
        "fps": 10,
        "loop": false
      },
      "attack": {
        "row": 3,
        "count": 4,
        "fps": 18,
        "loop": false
      },
      "hurt": {
        "row": 4,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 5,
        "count": 5,
        "fps": 9,
        "loop": false
      }
    }
  },
  "enemy_monk": {
    "file": "./assets/sprites/enemy_monk_sheet.png",
    "cellW": 96,
    "cellH": 64,
    "anchorX": 0.5,
    "anchorY": 0.90625,
    "anims": {
      "idle": {
        "row": 0,
        "count": 4,
        "fps": 6,
        "loop": true
      },
      "run": {
        "row": 1,
        "count": 6,
        "fps": 9,
        "loop": true
      },
      "windup": {
        "row": 2,
        "count": 3,
        "fps": 8,
        "loop": false
      },
      "attack": {
        "row": 3,
        "count": 4,
        "fps": 14,
        "loop": false
      },
      "guardBroken": {
        "row": 4,
        "count": 3,
        "fps": 7,
        "loop": true
      },
      "hurt": {
        "row": 5,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 6,
        "count": 5,
        "fps": 8,
        "loop": false
      }
    }
  },
  "boss_tenmonji": {
    "file": "./assets/sprites/boss_tenmonji_sheet.png",
    "cellW": 128,
    "cellH": 80,
    "anchorX": 0.5,
    "anchorY": 0.925,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 7,
        "loop": true
      },
      "run": {
        "row": 1,
        "count": 6,
        "fps": 12,
        "loop": true
      },
      "windup_iai": {
        "row": 2,
        "count": 4,
        "fps": 10,
        "loop": false
      },
      "attack": {
        "row": 3,
        "count": 5,
        "fps": 16,
        "loop": false
      },
      "stagger": {
        "row": 4,
        "count": 3,
        "fps": 7,
        "loop": true
      },
      "hurt": {
        "row": 5,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 6,
        "count": 5,
        "fps": 7,
        "loop": false
      }
    }
  },
  "boss_enkyo": {
    "file": "./assets/sprites/boss_enkyo_sheet.png",
    "cellW": 128,
    "cellH": 80,
    "anchorX": 0.5,
    "anchorY": 0.925,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 7,
        "loop": true
      },
      "run": {
        "row": 1,
        "count": 6,
        "fps": 12,
        "loop": true
      },
      "windup_iai": {
        "row": 2,
        "count": 4,
        "fps": 10,
        "loop": false
      },
      "attack": {
        "row": 3,
        "count": 5,
        "fps": 16,
        "loop": false
      },
      "stagger": {
        "row": 4,
        "count": 3,
        "fps": 7,
        "loop": true
      },
      "hurt": {
        "row": 5,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 6,
        "count": 5,
        "fps": 7,
        "loop": false
      }
    }
  },
  "boss_master": {
    "file": "./assets/sprites/boss_master_sheet.png",
    "cellW": 128,
    "cellH": 80,
    "anchorX": 0.5,
    "anchorY": 0.925,
    "anims": {
      "idle": {
        "row": 0,
        "count": 6,
        "fps": 6,
        "loop": true
      },
      "run": {
        "row": 1,
        "count": 6,
        "fps": 12,
        "loop": true
      },
      "windup_iai": {
        "row": 2,
        "count": 4,
        "fps": 10,
        "loop": false
      },
      "attack": {
        "row": 3,
        "count": 5,
        "fps": 16,
        "loop": false
      },
      "stagger": {
        "row": 4,
        "count": 3,
        "fps": 7,
        "loop": true
      },
      "hurt": {
        "row": 5,
        "count": 3,
        "fps": 14,
        "loop": false
      },
      "death": {
        "row": 6,
        "count": 5,
        "fps": 7,
        "loop": false
      }
    }
  }
};
