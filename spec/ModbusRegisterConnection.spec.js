import ModbusRegisterConnection,{openModbusRegisterConnection} from "../src/server/ModbusRegisterConnection.js";
import {modbusInitializeServer, modbusCreateMockHandlers, modbusCloseServer} from "../src/utils/modbus-util.js";
import {awaitEvent} from "../src/utils/js-util.js";

describe("ModbusRegisterConnection",()=>{
	it("works",async ()=>{
		let closeDispatched;

		let modbusServer=await modbusInitializeServer(modbusCreateMockHandlers({0: 123}),{port: 8502});
		let register1=await openModbusRegisterConnection({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		let register2=await openModbusRegisterConnection({host: "localhost", port: 8502, deviceId: 1, address: "400001"});
		register1.addEventListener("close",()=>closeDispatched=true);
		expect(register1.getValue()).toEqual(123);
		expect(register2.getValue()).toEqual(123);

		await register2.setValue(555);
		await new Promise(r=>setTimeout(r,1000));

		expect(register1.getValue()).toEqual(555);

		await modbusCloseServer(modbusServer);
		await new Promise(r=>setTimeout(r,100));

		expect(closeDispatched).toEqual(true);
	});
});