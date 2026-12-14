import WebSocketJsonRpcServer from "../src/utils/WebSocketJsonRpcServer.js";
import {connectWebSocketJsonRpcClient} from "../src/utils/WebSocketJsonRpcClient.js";
import {awaitEvent} from "../src/utils/js-util.js";

describe("websocket-json-rpc",()=>{
	it("works",async ()=>{
		class Handler {
			async add(a,b) {
				return (a+b);
			}
		};

		let server=new WebSocketJsonRpcServer(()=>new Handler());
		await server.listen(8080);

		let client=await connectWebSocketJsonRpcClient("ws://localhost:8080");

		let res=await client.add(1,2);
		expect(res).toEqual(3);

		await server.close();
	});
});