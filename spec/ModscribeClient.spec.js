import {modbusInitializeServer, modbusCreateMockHandlers, modbusCloseServer, modbusWrite} from "../src/utils/modbus-util.js";
import {modscribeCreateListeningServer} from "../src/server/ModscribeServer.js";
import ModscribeClient from "../src/client/ModscribeClient.js";
import {awaitEvent} from "../src/utils/js-util.js";

describe("ModscribeClient",()=>{
	it("works",async ()=>{
		let registers={0:1234};
		let modbusServer=await modbusInitializeServer(modbusCreateMockHandlers(registers),{port: 8502});
		let server=await modscribeCreateListeningServer(8080);

		let client1=new ModscribeClient("ws://localhost:8080",{pollInterval: 100});
		client1.open();
		await awaitEvent(client1,"open");
		let sub1=client1.getSubscription({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		await awaitEvent(sub1,"change");
		expect(sub1.value).toEqual(1234);

		let client2=new ModscribeClient("ws://localhost:8080");
		client2.open();
		await awaitEvent(client2,"open");
		let sub2=client2.getSubscription({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		await awaitEvent(sub2,"change");
		expect(sub2.value).toEqual(1234);

		sub2.value=555;
		await new Promise(r=>setTimeout(r,500));

		expect(sub1.value).toEqual(555);

		//let value=await sub.read();

		await client1.close();
		await client2.close();
		await server.close();
		await modbusCloseServer(modbusServer);
	});
});