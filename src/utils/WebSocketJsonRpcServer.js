import {WebSocketServer} from "ws";
import {awaitEvent} from "./js-util.js";

export default class WebSocketJsonRpcServer {
	constructor(handlerFactory) {
		this.handlerFactory=handlerFactory;
	}

	async listen(port) {
		this.wss=new WebSocketServer({port});
		await awaitEvent(this.wss,"listening",{rejectOn: "error"});

		this.wss.on("connection",ws=>{
			//console.log("connection: "+ws);

			ws.addEventListener("message",async ev=>{
				let data=JSON.parse(ev.data);
				//console.log(data);
				try {
					let handler=this.handlerFactory();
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