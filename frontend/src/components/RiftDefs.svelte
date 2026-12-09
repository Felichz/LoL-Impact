<script lang="ts">
  /* The map's terrain, once per page: every Rift draws it with <use>. */
  import { terrain } from "../lib/riftData";
</script>

<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="rift-walk"><path clip-rule="evenodd" d={terrain.ground} /></clipPath>
    <clipPath id="rift-tr"><polygon points="0,0 512,0 512,512" /></clipPath>
    <clipPath id="rift-bl"><polygon points="0,0 0,512 512,512" /></clipPath>
    <path id="rift-bases" fill-rule="evenodd" d={terrain.base} />
    <symbol id="rift" viewBox="0 0 512 512">
      <path class="wall" d={terrain.outline} />
      <path class="land" fill-rule="evenodd" d={terrain.ground} />
      <path class="water" fill-rule="evenodd" clip-path="url(#rift-walk)" d={terrain.river} />
      <use href="#rift-bases" class="b1" />
      <path class="b2" fill-rule="evenodd" d={terrain.base2} />
      <path class="b3" fill-rule="evenodd" d={terrain.base3} />
    </symbol>
  </defs>
</svg>

<style>
  .defs { position: absolute; }
  .wall { fill: var(--wall); }
  .land { fill: var(--land); }
  .water { fill: var(--water); }
  .b1 { fill: var(--b1); }
  .b2 { fill: var(--b2); }
  .b3 { fill: var(--b3); }
</style>
