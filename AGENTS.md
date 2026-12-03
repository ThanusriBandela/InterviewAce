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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- AI calls use Groq directly in src/lib/groq.server.ts; authenticated server handlers read GROQ_API_KEY and pass it to that helper — keeps the key and prompts server-side.
- Interview focus areas, roles, levels and prompt builders live in src/lib/interview-tracks.ts as a dependency-free browser-safe module — the UI, the server functions and the tests all read the same source of truth.
- Study-stage rules and role autocomplete data live in the browser-safe src/lib/study.ts, shared by prompts, selectors and tests — keeps difficulty and suggestions consistent.
- Account state has one root subscription; interview UI lives under the authenticated layout and both AI handlers verify authentication — route access alone cannot protect RPC calls.
- Degree, year and preferred job role remain in page state, never account metadata or storage — each fresh interview visit asks for study details again.
- Revision tests store questions, indexed answers, feedback and summaries in owner-only rows; education stays transient — supports private revision without saving profile details.
- Five distinct nonblank reviewed answers unlock server-verified concept analysis; retakes create a separate test — prevents duplicate attempts unlocking a summary and preserves prior results.
