import ModbusRTU from "modbus-serial";
import {modbusRead} from "../utils/modbus-util.js";

export default class ModbusWatch extends EventTarget {
	constructor({host, port, deviceId, address, pollInterval}) {
		super();

		this.pollInterval=pollInterval;
		if (!this.pollInterval)
			this.pollInterval=1000;

		this.address=address;
		this.modbusClient=new ModbusRTU();
		this.modbusClient.setID(deviceId);
		this.connectPromise=this.modbusClient.connectTCP(host,{port: port});
		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,this.pollInterval);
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

		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,this.pollInterval);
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