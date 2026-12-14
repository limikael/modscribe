import ModrpcServer from "../src/server/ModrpcServer.js";
import {connectWebSocketJsonRpcClient} from "../src/utils/WebSocketJsonRpcClient.js";
import {awaitEvent} from "../src/utils/js-util.js";
import ModbusRTU from "modbus-serial";
import {promisify} from "node:util";

describe("ModrpcServer",()=>{
	it("works",async ()=>{
		let registers={0: 1234, 1: 5678};
		let handlers={
			getHoldingRegister: (addr, unitId)=>{
				return registers[addr];
			},

		    setRegister: function(addr, value, unitID) {
		        //console.log("set register", addr, value, unitID);
		    	registers[addr]=value;

		        // Asynchronous handling supported also here
		        //return;
		    },
		};

		let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});
		await awaitEvent(modbusServer,"initialized",{rejectOn: "serverError"});

		let server=new ModrpcServer();
		await server.listen(8080);

		let client=await connectWebSocketJsonRpcClient("ws://localhost:8080");
		let res=await client.modbusRead({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		expect(res).toEqual(1234);
		//console.log(res);

		res=await client.modbusRead({host: "localhost", port: 8502,	deviceId: 1, address: "400002"});
		expect(res).toEqual(5678);

		await client.modbusWrite({host: "localhost", port: 8502,	deviceId: 1, address: "400002", value: 11});
		res=await client.modbusRead({host: "localhost", port: 8502,	deviceId: 1, address: "400002"});
		expect(res).toEqual(11);

		await server.close();
		await promisify(modbusServer.close.bind(modbusServer))();
	});
});