<script lang="ts">
  /* The five positions, drawn as the client draws them: the lane's corner of the map. */
  import type { Role } from "../lib/api";
  let { role, size = 14 }: { role: Role; size?: number } = $props();
  const P: Record<Role, [string, string?]> = {
    TOP: ["M2 2h12l-3 3H5v6l-3 3z", "M14 14V7l-3 3v1h-1l-3 3z"],
    JUNGLE: ["M3 1.5c2.8 2.8 4.5 5.6 5 9 .2-3.600 1.900-6.600 5-9-1 3.600-.6 5.600.5 7.700-1.800.3-3.300 2-5.500 5.300-2.200-3.300-3.700-5-5.500-5.300C3.600 7.100 4 5.100 3 1.500z"],
    MIDDLE: ["M11.500 2H14v2.500L4.500 14H2v-2.500z", "M2 2h7L7 4H4v3L2 9zM14 14H7l2-2h3V9l2-2z"],
    BOTTOM: ["M14 14H2l3-3h6V5l3-3z", "M2 2v7l3-3V5h1l3-3z"],
    UTILITY: ["M1 4.500h4.500L7 7.200 5.300 9zM15 4.500h-4.500L9 7.200 10.700 9zM8 7.500l1.700 5L8 14.500l-1.700-2zM6.200 2h3.600L8 4.400z"],
  };
</script>

<svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
  {#if P[role]}<path d={P[role][0]} />{#if P[role][1]}<path d={P[role][1]} opacity="0.32" />{/if}{/if}
</svg>
