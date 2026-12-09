import "jsr:@supabase/functions-js/edge-runtime.d.ts";
Deno.serve(() => Response.json({ ok: false, status: "diagnostic_disabled" }, { status: 404 }));
