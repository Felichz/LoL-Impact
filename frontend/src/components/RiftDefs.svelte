<script lang="ts">
  /* Once per page: the map's terrain, which every Rift draws with <use>, and the gradient of the small
     win-chance lines (your color above the coin flip, the rival's below). */
  import { terrain } from "../lib/riftData";
</script>

<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="coin-unit" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.36" class="sy" /><stop offset="0.5" class="sm" /><stop offset="0.64" class="sr" />
    </linearGradient>
    <clipPath id="rift-walk"><path clip-rule="evenodd" d={terrain.ground} /></clipPath>
    <clipPath id="rift-tr"><polygon points="0,0 512,0 512,512" /></clipPath>
    <clipPath id="rift-bl"><polygon points="0,0 0,512 512,512" /></clipPath>
    <path id="rift-bases" fill-rule="evenodd" d={terrain.base} />
    <symbol id="rift" viewBox="0 0 512 512" overflow="visible">
      <path class="wall" d={terrain.outline} />
      <path class="land" fill-rule="evenodd" d={terrain.ground} />
      <path class="water" fill-rule="evenodd" clip-path="url(#rift-walk)" d={terrain.river} />
      <use href="#rift-bases" class="b1" />
      <path class="b2" fill-rule="evenodd" d={terrain.base2} />
      <path class="b3" fill-rule="evenodd" d={terrain.base3} />
      <!-- the shoreline, cut by one fine light edge -->
      <path class="coast" d={terrain.ground} />
    </symbol>
  </defs>
</svg>

<style>
  .defs { position: absolute; }
  .sy { stop-color: var(--you); }
  .sm { stop-color: var(--ink-2); }
  .sr { stop-color: var(--rival); }
  .wall { fill: var(--wall); }
  .land { fill: var(--land); }
  .water { fill: var(--water); }
  .b1 { fill: var(--b1); }
  .b2 { fill: var(--b2); }
  .b3 { fill: var(--b3); }
  .coast { fill: none; stroke: var(--coast); stroke-width: 1; }
</style>
