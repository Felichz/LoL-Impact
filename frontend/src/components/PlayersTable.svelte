<script lang="ts">
  import type { PlayerAt, Side } from "../lib/api";
  import { ROLES } from "../lib/api";
  import { champions } from "../lib/champions.svelte";
  import { sameName, signed } from "../lib/format";
  import { i18n } from "../lib/i18n.svelte";
  import ChampIcon from "./ChampIcon.svelte";
  import RoleGlyph from "./RoleGlyph.svelte";
  import Tip from "./Tip.svelte";

  let { players, minute, mySide, me }: { players: PlayerAt[]; minute: number; mySide: Side; me: string } = $props();

  const t = $derived(i18n.t.playersTable);
  const at = $derived(players.filter((p) => p.landmark === minute));
  const order = (a: PlayerAt, b: PlayerAt) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role);
  const teams = $derived([
    { title: t.yourTeam, ally: true, rows: at.filter((p) => p.side === mySide).sort(order) },
    { title: t.rival, ally: false, rows: at.filter((p) => p.side !== mySide).sort(order) },
  ]);
  const isMe = (p: PlayerAt) => !!me && sameName(p.name, me);
</script>

<section class="players" aria-labelledby="pt-h">
  <h2 id="pt-h" class="sec-title">{t.title(minute)}</h2>

  <div class="wrap">
    <table>
      <thead>
        <tr class="label">
          <th scope="col" class="c-role">{t.lane}</th>
          <th scope="col">{t.player}</th>
          <th scope="col" class="r c-kd">{t.km}
            <Tip text={t.kmTip} /></th>
          <th scope="col" class="r">{t.gold}
            <Tip text={t.goldTip} /></th>
          <th scope="col" class="r c-cs">{t.cs}
            <Tip text={t.csTip} /></th>
          <th scope="col" class="pc">{t.vsLane}
            <Tip text={t.vsLaneTip} /></th>
        </tr>
      </thead>
      {#each teams as team}
        <tbody>
          <tr class="team" class:ally={team.ally}><th colspan="6" scope="colgroup">{team.title}</th></tr>
          {#each team.rows as p}
            {@const pc = p.pct == null ? null : Math.round(p.pct)}
            <tr class:me={isMe(p)}>
              <td class="c-role"><RoleGlyph role={p.role} /></td>
              <td>
                <span class="who">
                  <ChampIcon id={p.champ} size={26} />
                  <span class="names">
                    <span class="pn">{p.name || champions.name(p.champ)}{#if isMe(p)}<span class="tag-you">{t.you}</span>{/if}</span>
                    {#if p.name}<span class="cn">{champions.name(p.champ)}</span>{/if}
                  </span>
                </span>
              </td>
              <td class="r num c-kd">{p.kills} / {p.deaths}</td>
              <td class="r num" class:dim={p.gold_adv < 0}>{signed(p.gold_adv)}</td>
              <td class="r num c-cs" class:dim={p.cs_adv < 0}>{signed(p.cs_adv)}</td>
              <td class="pc">
                {#if pc == null}
                  <span class="dim">—</span>
                {:else}
                  <span class="pcw"><span class="pbar" role="img" aria-label={t.percentile(pc)}>
                    <span class="track"></span>
                    <span class="fill" style:width="{pc}%"></span>
                    <span class="knob" style:left="{pc}%"></span>
                  </span>
                  <span class="num pv">{pc}</span></span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
  </div>
</section>

<style>
  .players { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .wrap { overflow-x: auto; margin: 0 -4px; padding: 0 4px; }
  table { width: 100%; border-collapse: collapse; min-width: 620px; }
  th { text-align: left; font-weight: 450; font-size: 11px; padding: 0 10px 8px; border-bottom: 1px solid var(--rule-strong); white-space: nowrap; }
  th.r { text-align: right; }
  thead th { vertical-align: bottom; }
  thead th :global(.tip) { vertical-align: -3px; }
  .team th {
    padding: 16px 10px 6px;
    font-family: var(--font-sans); font-weight: 650; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--enemy-ink); border-bottom: 1px solid var(--rule);
  }
  .team.ally th { color: var(--ally-ink); }
  td { padding: 8px 10px; border-bottom: 1px solid var(--rule); font-size: 13px; vertical-align: middle; }
  td.r { text-align: right; font-size: 12.5px; }
  tr.me td { background: var(--accent-wash); }
  tr.me td:first-child { box-shadow: inset 1px 0 0 var(--accent); }
  .who { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .names { display: grid; line-height: 1.25; min-width: 0; }
  .pn { font-weight: 550; white-space: nowrap; }
  .cn { font-size: 12px; color: var(--ink-3); }
  .dim { color: var(--ink-3); }
  .pc { width: 190px; }
  .pcw { display: flex; align-items: center; gap: 10px; }
  .pbar { position: relative; flex: 1; height: 12px; }
  .track { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ash-soft); }
  .fill { position: absolute; left: 0; top: 50%; height: 4px; margin-top: -2px; background: var(--accent); border-radius: 2px; }
  .knob { position: absolute; top: 50%; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; background: var(--paper); box-shadow: inset 0 0 0 2px var(--accent); }
  .pv { width: 22px; text-align: right; font-size: 12px; }

  @media (max-width: 620px) {
    table { min-width: 0; }
    .c-role, .c-cs, .c-kd { display: none; }
    th, td { padding-left: 6px; padding-right: 6px; }
    .pc { width: 118px; }
  }
</style>
