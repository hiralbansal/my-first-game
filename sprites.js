/**
 * Crisp pixel-art sprite definitions & canvas renderer for the Panda Runner game.
 * Uses grid strings so every pixel is sharp and scales cleanly without external assets.
 *
 * Legend:
 *   '.' = transparent
 *   '#' = panda black (ears, patches, limbs)
 *   'F' = panda pink fur
 *   'W' = white eye glint
 *   'G' = bamboo / leaf primary green
 *   'L' = bamboo highlight / light green
 *   'D' = bamboo dark node / outline
 *   'P' = rosy pink cheek blush
 */

(function (global) {
  'use strict';

  // Standing / Idle Panda (22x23)
  const PANDA_IDLE = [
    '..####..........####..',
    '.######........######.',
    '.######........######.',
    '..####FFFFFFFFFF####..',
    '...FFFFFFFFFFFFFFFF...',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FFF###FFFFFF###FFF..',
    '..FF#####FFFF#####FF..',
    '..FF##W##FFFF##W##FF..',
    '..FF#####F##F#####FF..',
    '..FFF###FFFFFF###FFF..',
    '...FFPFFFF##FFFFPFF...',
    '....FFFFFFFFFFFFFF....',
    '...####FFFFFFFF####...',
    '..######FFFFFF######..',
    '..######FFFFFF######..',
    '..#####FFFFFFFF#####..',
    '...###FFFFFFFFFF###...',
    '.....FFFFFFFFFFFF.....',
    '.....####....####.....',
    '.....####....####.....',
    '.....####....####.....',
    '....#####....#####....'
  ];

  // Blinking Idle Panda (22x23)
  const PANDA_BLINK = [
    '..####..........####..',
    '.######........######.',
    '.######........######.',
    '..####FFFFFFFFFF####..',
    '...FFFFFFFFFFFFFFFF...',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FF#####FFFF#####FF..',
    '..FF#####FFFF#####FF..',
    '..FF#####F##F#####FF..',
    '..FFF###FFFFFF###FFF..',
    '...FFPFFFF##FFFFPFF...',
    '....FFFFFFFFFFFFFF....',
    '...####FFFFFFFF####...',
    '..######FFFFFF######..',
    '..######FFFFFF######..',
    '..#####FFFFFFFF#####..',
    '...###FFFFFFFFFF###...',
    '.....FFFFFFFFFFFF.....',
    '.....####....####.....',
    '.....####....####.....',
    '.....####....####.....',
    '....#####....#####....'
  ];

  // Running Frame 1 (left foot forward, right foot tucked) (22x23)
  const PANDA_RUN_1 = [
    '..####..........####..',
    '.######........######.',
    '.######........######.',
    '..####FFFFFFFFFF####..',
    '...FFFFFFFFFFFFFFFF...',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FFF###FFFFFF###FFF..',
    '..FF#####FFFF#####FF..',
    '..FF##W##FFFF##W##FF..',
    '..FF#####F##F#####FF..',
    '..FFF###FFFFFF###FFF..',
    '...FFPFFFF##FFFFPFF...',
    '....FFFFFFFFFFFFFF....',
    '...####FFFFFFFF####...',
    '..######FFFFFF######..',
    '..######FFFFFF######..',
    '...####FFFFFFFF#####..',
    '....##FFFFFFFFFF###...',
    '.....FFFFFFFFFFFF.....',
    '.....####....#####....',
    '....####......####....',
    '...#####..............',
    '...#####..............'
  ];

  // Running Frame 2 (right foot forward, left foot tucked) (22x23)
  const PANDA_RUN_2 = [
    '..####..........####..',
    '.######........######.',
    '.######........######.',
    '..####FFFFFFFFFF####..',
    '...FFFFFFFFFFFFFFFF...',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FFF###FFFFFF###FFF..',
    '..FF#####FFFF#####FF..',
    '..FF##W##FFFF##W##FF..',
    '..FF#####F##F#####FF..',
    '..FFF###FFFFFF###FFF..',
    '...FFPFFFF##FFFFPFF...',
    '....FFFFFFFFFFFFFF....',
    '...####FFFFFFFF####...',
    '..######FFFFFF######..',
    '..######FFFFFF######..',
    '..#####FFFFFFFF####...',
    '...###FFFFFFFFFF##....',
    '.....FFFFFFFFFFFF.....',
    '....#####....####.....',
    '....####......####....',
    '..............#####...',
    '..............#####...'
  ];

  // Jumping Panda (arms slightly up, legs tucked) (22x23)
  const PANDA_JUMP = [
    '..####..........####..',
    '.######........######.',
    '.######........######.',
    '..####FFFFFFFFFF####..',
    '...FFFFFFFFFFFFFFFF...',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FFF###FFFFFF###FFF..',
    '..FF#####FFFF#####FF..',
    '..FF##W##FFFF##W##FF..',
    '..FF#####F##F#####FF..',
    '..FFF###FFFFFF###FFF..',
    '...FFPFFFF##FFFFPFF...',
    '..####FFFFFFFFFF####..',
    '.######FFFFFFFF######.',
    '.#####FFFFFFFFFF#####.',
    '..###FFFFFFFFFFFF###..',
    '.....FFFFFFFFFFFF.....',
    '.....FFFFFFFFFFFF.....',
    '....#####....#####....',
    '....####......####....',
    '....####......####....',
    '......................',
    '......................'
  ];

  // Crashed / Shocked Panda (22x23)
  const PANDA_CRASH = [
    '..####..........####..',
    '.######........######.',
    '.######........######.',
    '..####FFFFFFFFFF####..',
    '...FFFFFFFFFFFFFFFF...',
    '..FFFFFFFFFFFFFFFFFF..',
    '..FFF###FFFFFF###FFF..',
    '..FF#W#W#FFFF#W#W#FF..',
    '..FF##W##FFFF##W##FF..',
    '..FF#W#W#F##F#W#W#FF..',
    '..FFF###FFFFFF###FFF..',
    '...FFFFFFF##FFFFFFF...',
    '....FFFFFFFFFFFFFF....',
    '...####FFFFFFFF####...',
    '..######FFFFFF######..',
    '..######FFFFFF######..',
    '..#####FFFFFFFF#####..',
    '...###FFFFFFFFFF###...',
    '.....FFFFFFFFFFFF.....',
    '.....####....####.....',
    '.....####....####.....',
    '.....####....####.....',
    '....#####....#####....'
  ];

  // Ducking Panda Frame 1 (low & wide, 28x14)
  const PANDA_DUCK_1 = [
    '............####......####..',
    '...........######....######.',
    '....#####..###FFFFFFFFFF###.',
    '..########FFFFFFFFFFFFFFFF..',
    '.#########FFFF###FFFF###FFF.',
    '##########FFF#####FF#####FF.',
    '##FFFFFFFFFFF##W##FF##W##FF.',
    '.##FFFFFFFFFF#####FF#####FF.',
    '..##FFFFFFFFFF###FFFF###FFF.',
    '...##FFFFFFFFFFPFF##FFFPFF..',
    '....#####FFFFFFFFFFFFFFFF...',
    '.....####....######..####...',
    '....####.......#####........',
    '....#####...................'
  ];

  // Ducking Panda Frame 2 (low & wide, 28x14)
  const PANDA_DUCK_2 = [
    '............####......####..',
    '...........######....######.',
    '....#####..###FFFFFFFFFF###.',
    '..########FFFFFFFFFFFFFFFF..',
    '.#########FFFF###FFFF###FFF.',
    '##########FFF#####FF#####FF.',
    '##FFFFFFFFFFF##W##FF##W##FF.',
    '.##FFFFFFFFFF#####FF#####FF.',
    '..##FFFFFFFFFF###FFFF###FFF.',
    '...##FFFFFFFFFFPFF##FFFPFF..',
    '....#####FFFFFFFFFFFFFFFF...',
    '.....######..####....####...',
    '.......#####..........####..',
    '......................#####.'
  ];

  // Small Bamboo Stalk (12x20)
  const BAMBOO_SMALL = [
    '.......GG...',
    '......GGG...',
    '...GGGG.....',
    '....DGGLD...',
    '....DGGLD...',
    '....DDDDD...',
    '.GG.DGGLD...',
    'GGG.DGGLD...',
    '.GGGDGGLD...',
    '....DDDDD...',
    '....DGGLD.GG',
    '....DGGLDGGG',
    '....DGGLDGG.',
    '....DDDDD...',
    '....DGGLD...',
    '....DGGLD...',
    '....DDDDD...',
    '....DGGLD...',
    '....DGGLD...',
    '....DDDDD...'
  ];

  // Tall Bamboo Stalk (14x27)
  const BAMBOO_TALL = [
    '........GGG...',
    '.......GGGG...',
    '....GGGG......',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DDDDDD...',
    '.GG..DGGGLD...',
    'GGGG.DGGGLD...',
    '.GGGGDGGGLD...',
    '.....DDDDDD...',
    '.....DGGGLD.GG',
    '.....DGGGLDGGG',
    '.....DGGGLDGG.',
    '.....DGGGLD...',
    '.....DDDDDD...',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DDDDDD...',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DDDDDD...',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DGGGLD...',
    '.....DDDDDD...'
  ];

  // Double Bamboo Cluster (20x22)
  const BAMBOO_DOUBLE = [
    '.............GGG....',
    '............GGGG....',
    '....GG......DGGLD...',
    '...GGG......DGGLD...',
    '.GGGG.......DDDDD...',
    '..DGGLD..GG.DGGLD...',
    '..DGGLD.GGGGDGGLD...',
    '..DDDDD..GGGDGGLD...',
    '..DGGLD.....DDDDD...',
    '..DGGLD.....DGGLD.GG',
    '..DDDDD.....DGGLDGGG',
    '..DGGLD..GG.DGGLDGG.',
    '..DGGLD.GGG.DDDDD...',
    '..DGGLDGG...DGGLD...',
    '..DDDDD.....DGGLD...',
    '..DGGLD.....DDDDD...',
    '..DGGLD.....DGGLD...',
    '..DDDDD.....DGGLD...',
    '..DGGLD.....DDDDD...',
    '..DGGLD.....DGGLD...',
    '..DGGLD.....DGGLD...',
    '..DDDDD.....DDDDD...'
  ];

  // Triple Bamboo Cluster (28x24)
  const BAMBOO_TRIPLE = [
    '............GGG.............',
    '...........GGGG.............',
    '...........DGGGLD....GG.....',
    '....GG.....DGGGLD...GGG.....',
    '...GGG.....DDDDDD.GGGG......',
    '.GGGG......DGGGLD..DGGLD....',
    '..DGGLD.GG.DGGGLD..DGGLD.GG.',
    '..DGGLDGGGGDGGGLD..DDDDDGGG.',
    '..DDDDD.GGGDGGGLD..DGGLDGG..',
    '..DGGLD....DDDDDD..DGGLD....',
    '..DGGLD....DGGGLD..DDDDD....',
    '..DDDDD....DGGGLD..DGGLD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DGGLD....DDDDDD..DDDDD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DDDDD....DGGGLD..DGGLD....',
    '..DGGLD....DDDDDD..DDDDD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DDDDD....DDDDDD..DDDDD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DGGLD....DGGGLD..DGGLD....',
    '..DDDDD....DDDDDD..DDDDD....'
  ];

  // Flying Bamboo Bee Frame 1 (wings up, facing left) (24x16)
  const BEE_UP = [
    '....K......SSSS.........',
    '.....K....SBBBBS........',
    '.........SBBBBBBS.......',
    '.........SBBBBBBS.......',
    '..........SBBBBS........',
    '...........SSSS.........',
    '...KKKK..YYYYKKKKYY.....',
    '..KKWKKKYYYYYKKKKYYY....',
    '.KKKKKKKYYYYYKKKKYYYYKKK',
    '.KKKKKKKYYYYYKKKKYYYY...',
    '..KKKKKKYYYYYKKKKYYY....',
    '...KKKKKYYYYYKKKKYY.....',
    '....KKKKKKKKKKKKK.......',
    '........................',
    '........................',
    '........................'
  ];

  // Flying Bamboo Bee Frame 2 (wings down, facing left) (24x16)
  const BEE_DOWN = [
    '....K...................',
    '.....K..................',
    '........................',
    '........................',
    '........................',
    '........................',
    '...KKKK..YYYYKKKKYY.....',
    '..KKWKKKYYYYYKKKKYYY....',
    '.KKKKKKKSSSSSBBBBYYYYKKK',
    '.KKKKKKKSBBBBBBBBSYYY...',
    '..KKKKKKSBBBBBBBBSYY....',
    '...KKKKK.SBBBBBBS.......',
    '....KKKK..SBBBBS........',
    '...........SSSS.........',
    '........................',
    '........................'
  ];

  // Pixel Cloud (24x9)
  const CLOUD = [
    '........######..........',
    '......##########........',
    '.....############.......',
    '...################.....',
    '.####################...',
    '######################..',
    '.#####################..',
    '........................',
    '........................'
  ];

  const PALETTES = {
    day: {
      '#': '#18181b',
      'F': '#ff9ebb',
      'W': '#ffffff',
      'G': '#3c8d40',
      'L': '#6fc276',
      'D': '#255a28',
      'P': '#ff5c8a',
      'K': '#2b2b2b',
      'Y': '#f4b41a',
      'B': '#e3f4ff',
      'S': '#6aa9d4'
    },
    night: {
      '#': '#34343d',
      'F': '#ffa6c4',
      'W': '#ffffff',
      'G': '#68c46d',
      'L': '#9be89f',
      'D': '#408c44',
      'P': '#ff5c8a',
      'K': '#45454e',
      'Y': '#ffd166',
      'B': '#d6f0ff',
      'S': '#7cc6fe'
    }
  };

  /**
   * Renders a pixel grid at integer coordinates with specified pixel scale.
   */
  function drawSprite(ctx, grid, x, y, pixelSize, isNight, customColor) {
    const palette = isNight ? PALETTES.night : PALETTES.day;
    const baseX = Math.round(x);
    const baseY = Math.round(y);

    for (let row = 0; row < grid.length; row++) {
      const line = grid[row];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        if (ch === '.') continue;
        ctx.fillStyle = customColor || palette[ch] || '#333333';
        ctx.fillRect(
          baseX + col * pixelSize,
          baseY + row * pixelSize,
          pixelSize,
          pixelSize
        );
      }
    }
  }

  global.PandaSprites = {
    PANDA_IDLE,
    PANDA_BLINK,
    PANDA_RUN_1,
    PANDA_RUN_2,
    PANDA_JUMP,
    PANDA_CRASH,
    PANDA_DUCK_1,
    PANDA_DUCK_2,
    BAMBOO_SMALL,
    BAMBOO_TALL,
    BAMBOO_DOUBLE,
    BAMBOO_TRIPLE,
    BEE_UP,
    BEE_DOWN,
    CLOUD,
    drawSprite
  };
})(window);
