import ModbusWatch from "./ModbusWatch.js";
import {modbusRead, modbusWrite} from "../utils/modbus-util.js";
import ModbusRTU from "modbus-serial";
import {openModbusRegisterConnection} from "./ModbusRegisterConnection.js";

export default class ModscribeServerConnection {
	constructor(server, ws, request) {
		this.server=server;
		this.ws=ws;
		this.request=request;
		this.registers={};
		this.nextId=1;
		/*ws.addEventListener("close",()=>{
			for (let watchId of Object.keys(this.watches))
				this.removeWatch(watchId);
			//console.log("ws close..");
		});*/
	}

	async registerOpen({host, port, deviceId, address, pollInterval}) {
		let register=await openModbusRegisterConnection({host, port, deviceId, address, pollInterval});
		register.addEventListener("change",this._handleRegisterChange);
		register.id=this.nextId++;
		this.registers[register.id]=register;

		return {registerId: register.id, value: register.getValue()}
	}

	async registerClose(registerId) {
		let register=this.registers[registerId];
		if (!register)
			throw new Error("register doesn't exist");

		register.removeEventListener("change",this._handleRegisterChange);
		register.close();
		delete this.registers[register.id];
	}

	async registerSet(registerId, value) {
		let register=this.registers[registerId];
		if (!register)
			throw new Error("register doesn't exist");

		await register.setValue(value);
		return ({
			registerId: register.id,
			value: register.getValue()
		});
	}

	_handleRegisterChange=ev=>{
		let register=this.registers[ev.target.id];

		this.ws.dispatchRemoteEvent(new CustomEvent("registerChange",{detail: {
			registerId: register.id,
			value: register.getValue()
		}}));
	}
}
