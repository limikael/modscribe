import WebSocketJsonRpcServer from "../src/utils/WebSocketJsonRpcServer.js";
import {connectWebSocketJsonRpcClient} from "../src/utils/WebSocketJsonRpcClient.js";
import {awaitEvent} from "../src/utils/js-util.js";

describe("websocket-json-rpc",()=>{
	it("rpc",async ()=>{
		class Handler {
			constructor(connection) {
				this.connection=connection;
				//console.log(connection);
			}

			async dispatch() {
				this.connection.dispatchRemoteEvent(new CustomEvent("hello",{detail: {a: 123}}));
			}

			async add(a,b) {
				return (a+b);
			}
		};

		let server=new WebSocketJsonRpcServer((connection)=>new Handler(connection));
		await server.listen(8080);

		let client=await connectWebSocketJsonRpcClient("ws://localhost:8080");
		let gotEv;
		client.addEventListener("hello",ev=>{
			gotEv=ev;
		});

		let res=await client.add(1,2);
		expect(res).toEqual(3);

		await client.dispatch();
		await new Promise(r=>setTimeout(r,100));
		expect(gotEv.detail.a).toEqual(123);

		await server.close();
	});
});