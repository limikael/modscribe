import ModscribeServer, {modscribeCreateListeningServer} from "../src/server/ModscribeServer.js";
import {connectWebSocketJsonRpcClient} from "../src/utils/WebSocketJsonRpcClient.js";
import {awaitEvent} from "../src/utils/js-util.js";
import ModbusRTU from "modbus-serial";
import {promisify} from "node:util";
import {modbusInitializeServer, modbusCreateMockHandlers, modbusCloseServer} from "../src/utils/modbus-util.js";

describe("ModscribeServer",()=>{
	it("can read, write and watch",async ()=>{
		let registers={0: 123};
		let modbusServer=await modbusInitializeServer(modbusCreateMockHandlers(registers),{port: 8502});
		let server=await modscribeCreateListeningServer(8080);
		let client=await connectWebSocketJsonRpcClient("ws://localhost:8080");
		let evdetails=[];
		client.addEventListener("registerChange",(ev)=>{
			evdetails.push(ev.detail);
		});

		let reg;
		reg=await client.registerOpen({host: "localhost", port: 8502, deviceId: 1, address: "400001", pollInterval: 100});
		reg=await client.registerOpen({host: "localhost", port: 8502, deviceId: 1, address: "400001", pollInterval: 100});

		await client.registerSet(reg.registerId,555);
		await new Promise(r=>setTimeout(r,500));

		expect(evdetails).toEqual([{ registerId: 2, value: 555 }, { registerId: 1, value: 555 }]);

		await client.registerClose(reg.registerId);

		//console.log(reg);

		await client.close();
		await server.close();
		await modbusCloseServer(modbusServer);
	});
});