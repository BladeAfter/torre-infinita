<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- Keep deterministic defense rules in `src/lib/tower-game.ts` and their tests in `src/test/tower-game.test.ts` so balancing and purchases are independently verifiable.
- Keep gameplay and records in React session state; no persistent leaderboard or accounts are provided.
- Advance gameplay only while playing, and keep arena pan/zoom independent of simulation coordinates so visual navigation never changes combat.
- Keep currency card artwork in CDN asset pointers used by Resources; resource illustrations must not change combat or currency balances.
- Build creature wings in `src/game/art.ts` as a procedural rig (joints → `Batch.limb` bones and `Batch.tri` membrane) posed from enemy state; wings only read combat state, so visuals never change balance. Mirror winged kinds in the 2D `fallback.ts`.
- Keep all player-facing game copy in `src/game/i18n/` with one catalog per locale and shared completeness types in `types.ts`; combat identifiers and `src/lib/tower-game.ts` rules stay language-independent, and locale changes must not recreate the `Session`.
