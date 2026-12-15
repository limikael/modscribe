import ModscribeServer from "../src/server/ModscribeServer.js";
import {connectWebSocketJsonRpcClient} from "../src/utils/WebSocketJsonRpcClient.js";
import {awaitEvent} from "../src/utils/js-util.js";
import ModbusRTU from "modbus-serial";
import {promisify} from "node:util";

describe("ModscribeServer",()=>{
	it("can read and write",async ()=>{
		let registers={0: 1234, 1: 5678};
		let handlers={
			getHoldingRegister: (addr, unitId)=>{
				return registers[addr];
			},

		    setRegister: function(addr, value, unitID) {
		    	registers[addr]=value;
		    },
		};

		let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});
		await awaitEvent(modbusServer,"initialized",{rejectOn: "serverError"});

		let server=new ModscribeServer();
		await server.listen(8080);

		let client=await connectWebSocketJsonRpcClient("ws://localhost:8080");
		let res=await client.modbusRead({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		expect(res).toEqual(1234);
		//console.log(res);

		res=await client.modbusRead({host: "localhost", port: 8502,	deviceId: 1, address: "400002"});
		expect(res).toEqual(5678);

		await client.modbusWrite({host: "localhost", port: 8502, deviceId: 1, address: "400002", value: 11});
		res=await client.modbusRead({host: "localhost", port: 8502,	deviceId: 1, address: "400002"});
		expect(res).toEqual(11);

		await client.close();
		await new Promise(r=>setTimeout(r,100));

		await server.close();
		await promisify(modbusServer.close.bind(modbusServer))();
	});

	it("can watch",async ()=>{
		let registers={0: 1234, 1: 5678};
		let handlers={
			getHoldingRegister: (addr, unitId)=>registers[addr],
		    setRegister: (addr, value, unitID)=>registers[addr]=value,
		};

		let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});
		await awaitEvent(modbusServer,"initialized",{rejectOn: "serverError"});

		let server=new ModscribeServer({pollInterval: 100});
		await server.listen(8080);

		let client=await connectWebSocketJsonRpcClient("ws://localhost:8080");
		let seenChanges=[];

		client.addEventListener("watchChange",ev=>{
			seenChanges.push(ev.detail.value);
			//console.log("change: "+ev.detail.value)
		});

		await client.createWatch({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		let wid=await client.createWatch({host: "localhost", port: 8502, deviceId: 1, address: "400002"});
		await new Promise(r=>setTimeout(r,200));
		await client.modbusWrite({host: "localhost", port: 8502, deviceId: 1, address: "400002", value: "555"});
		await new Promise(r=>setTimeout(r,200));
		await client.removeWatch(wid);
		await client.modbusWrite({host: "localhost", port: 8502, deviceId: 1, address: "400002", value: "888"});
		await new Promise(r=>setTimeout(r,200));

		expect(seenChanges).toEqual([1234,5678,555]);

		await client.close();
		await server.close();
		await promisify(modbusServer.close.bind(modbusServer))();
	});
});