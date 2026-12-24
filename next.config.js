/** BS NEWS owner-only verification branch; never use as a production configuration. */
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='verify/blog-ai-drafts-main-20261021')throw new Error('NEWS verification branch: preview only');
module.exports={pageExtensions:['bspilot.js'],env:{NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_ANON_KEY:''},async headers(){return [{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},{key:'Cache-Control',value:'private, no-store'}]}]}};
