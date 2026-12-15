import ModscribeServer from "./ModscribeServer.js";

export function modscribeVitePlugin(options = {}) {
	if (!options.pathname)
		options.pathname="/modscribe";

	const modscribe=new ModscribeServer(options);

	return {
		name: "modscribe",
		configureServer: async (server)=>{
			/*server.httpServer.on("upgrade", (req) => {
				console.log("Upgrade:", req.url);
			});*/

			return await modscribe.attachToHttpServer(server.httpServer,options.pathname);
		}
  	};
}