export default {
  async scheduled(_controller, env, ctx) {
    const secret = env.ZO_WATCH_CRON;
    if (!secret) return;
    ctx.waitUntil(
      fetch(env.WATCH_URL, {
        method: 'POST',
        headers: { 'x-zo-watch': secret },
      }).then((res) => {
        console.log(JSON.stringify({ check: res.status }));
      }),
    );
  },
} satisfies ExportedHandler<Env>;
