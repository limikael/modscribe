import {promisify} from "node:util";
import ModbusRTU from "modbus-serial";
import {awaitEvent} from "./js-util.js";

export async function modbusRead(modbusClient, address) {
	address=Number(address);
	let res=await modbusClient.readHoldingRegisters(address-400001,1);
	return res.data[0];
}

export async function modbusWrite(modbusClient, address, value) {
	address=Number(address);
	await modbusClient.writeRegister(address-400001,value);
}

export async function modbusCloseServer(modbusServer) {
	await promisify(modbusServer.close.bind(modbusServer))();
}

export function modbusCreateMockHandlers() {
	let registers={};
	let handlers={
		getHoldingRegister: (addr, unitId)=>registers[addr],
	    setRegister: (addr, value, unitID)=>registers[addr]=value,
	};

	return handlers;
}

export async function modbusInitializeServer(handlers, options={}) {
	let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});
	await awaitEvent(modbusServer,"initialized",{rejectOn: "serverError"});

	return modbusServer;	
}