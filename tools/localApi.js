/** Runs api/ inside the development server, so nothing is missing locally. */
export function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use('/api', async (request, response) => {
        const url = new URL(request.url, 'http://localhost');
        const { answer } = await server.ssrLoadModule('/api/routes.js');
        const {
          status = 200,
          headers = {},
          body,
          jsonBody,
        } = await answer(url.pathname.slice(1), url.searchParams);
        response.writeHead(status, {
          ...(jsonBody && { 'Content-Type': 'application/json' }),
          ...headers,
        });
        response.end(jsonBody ? JSON.stringify(jsonBody) : body);
      });
    },
  };
}
