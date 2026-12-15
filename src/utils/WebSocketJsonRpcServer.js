import {WebSocketServer} from "ws";
import {awaitEvent} from "./js-util.js";

export default class WebSocketJsonRpcServer {
	constructor(handlerFactory) {
		this.handlerFactory=handlerFactory;
	}

	async listen(port) {
		this.wss=new WebSocketServer({port});
		await awaitEvent(this.wss,"listening",{rejectOn: "error"});
		this.initWss();
	}

	async attachToHttpServer(httpServer, attachPathname="/") {
		this.wss=new WebSocketServer({noServer: true});
		this.initWss();
		httpServer.on("upgrade",(req, sock, head)=>{
			const {pathname}=new URL(req.url, 'wss://base.url');
			if (pathname!=attachPathname)
				return;

			this.wss.handleUpgrade(req, sock, head, ws=>{
				this.wss.emit("connection",ws,req);
			});
		});
	}

	initWss() {
		this.wss.on("connection",(ws, request)=>{
			ws.dispatchRemoteEvent=ev=>{
				//console.log(ev.detail);

				ws.send(JSON.stringify({
					params: {
						type: ev.type,
						detail: ev.detail
					}
				}));
			}

			let handler=this.handlerFactory(ws,request);

			//console.log("connection: "+ws);

			ws.addEventListener("message",async ev=>{
				let data=JSON.parse(ev.data);
				//console.log(data);
				try {
					if (data.method[0]=="_")
						throw new Error("private");

					if (!handler[data.method])
						throw new Error("Method doesn't exist: "+data.method);

					let result=await handler[data.method](...data.params);
					ws.send(JSON.stringify({
						id: data.id,
						result: result
					}));
				}

				catch (e) {
					ws.send(JSON.stringify({
						id: data.id,
						error: e.message
					}));
				}
			});
		});
	}

	async close() {
		for (const client of this.wss.clients)
		    client.terminate()

		await new Promise(resolve => this.wss.close(resolve));
	}
}