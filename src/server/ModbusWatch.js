import ModbusRTU from "modbus-serial";
import {modbusRead} from "../utils/modbus-util.js";

export default class ModbusWatch extends EventTarget {
	constructor({host, port, deviceId, address}) {
		super();

		this.address=address;
		this.modbusClient=new ModbusRTU();
		this.modbusClient.setID(deviceId);
		this.connectPromise=this.modbusClient.connectTCP(host,{port: port});
		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,100);
	}

	setValue(newValue) {
		if (newValue===this.value)
			return;

		this.value=newValue;
		this.dispatchEvent(new Event("change"));
	}

	handleRefreshTimeout=async ()=>{
		if (this.modbusClient.isOpen) {
			let value=await modbusRead(this.modbusClient,this.address);
			this.setValue(value);
		}

		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,100);
	}

	close() {
		if (this.refreshTimeout) {
			clearTimeout(this.refreshTimeout);
			this.refreshTimeout=null;
		}

		if (this.modbusClient)
			this.modbusClient.close();

		this.modbusClient=null;
	}
}