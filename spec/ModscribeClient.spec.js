import {modbusInitializeServer, modbusCreateMockHandlers, modbusCloseServer, modbusWrite} from "../src/utils/modbus-util.js";
import {modscribeCreateListeningServer} from "../src/server/ModscribeServer.js";
import ModscribeClient from "../src/client/ModscribeClient.js";
import {awaitEvent} from "../src/utils/js-util.js";

describe("ModscribeClient",()=>{
	it("works",async ()=>{
		let modbusServer=await modbusInitializeServer(modbusCreateMockHandlers(),{port: 8502});
		let server=await modscribeCreateListeningServer(8080);

		let client=new ModscribeClient("ws://localhost:8080");
		client.open();

		await awaitEvent(client,"open");
		await client.rpc.modbusWrite({host: "localhost", port: 8502, deviceId: 1, address: "400001", value: 123});

		let sub=client.getSubscription({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		await awaitEvent(sub,"change");
		expect(sub.value).toEqual(123);

		await sub.write(555);

		//await new Promise(r=>setTimeout(r,1000));
		//let value=await sub.read();

		await client.close();
		await server.close();
		await modbusCloseServer(modbusServer);
	});

	it("read/write by wid",async ()=>{
		let modbusServer=await modbusInitializeServer(modbusCreateMockHandlers({0: 123}),{port: 8502});
		let server=await modscribeCreateListeningServer(8080);

		let client=new ModscribeClient("ws://localhost:8080");
		client.open();
		await awaitEvent(client,"open");

		let wid=await client.rpc.createWatch({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		let v=await client.rpc.modbusRead({watchId: wid});
		//console.log("wid: "+wid+" vv: "+v);

		v=await client.rpc.modbusWrite({watchId: wid, address: "400001", value: 987, readback: true});
		expect(v).toEqual(987);

		v=await client.rpc.modbusRead({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		expect(v).toEqual(987);

		await client.close();
		await server.close();
		await modbusCloseServer(modbusServer);
	});
});