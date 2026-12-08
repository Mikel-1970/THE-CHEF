/** Local static check adapter. Deployment still uses Supabase's Deno compiler. */
declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Response | Promise<Response>): unknown;
};
declare module 'jsr:@supabase/functions-js/edge-runtime.d.ts' {}
declare module 'npm:@supabase/supabase-js@2.116.0' {
  export { createClient } from '@supabase/supabase-js';
}
