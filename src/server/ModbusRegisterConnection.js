import ModbusRTU from "modbus-serial";
import {modbusRead, modbusWrite} from "../utils/modbus-util.js";
import Semaphore from "../utils/Semaphore.js";

export default class ModbusRegisterConnection extends EventTarget {
	constructor({host, port, deviceId, address, pollInterval}) {
		super();

		this.host=host;
		this.port=port;
		this.deviceId=deviceId;
		this.address=address;
		this.pollInterval=pollInterval;
		if (!this.pollInterval)
			this.pollInterval=1000;

		this.semaphore=new Semaphore();
	}

	async connect() {
		this.modbusClient=new ModbusRTU();
		this.modbusClient.setID(this.deviceId);
		this.modbusClient.on("close",this.handleClose);
		await this.modbusClient.connectTCP(this.host,{port: this.port});
		this.value=await modbusRead(this.modbusClient,this.address);
		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,this.pollInterval);
	}

	handleRefreshTimeout=async ()=>{
		this.refreshTimeout=null;

		let changed;
		await this.semaphore.critical(async ()=>{
			let oldValue=this.value;
			this.value=await modbusRead(this.modbusClient,this.address);
			changed=(oldValue!==this.value);
		});

		if (changed)
			this.dispatchEvent(new Event("change"));

		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,this.pollInterval);
	}

	async setValue(value) {
		let changed;
		await this.semaphore.critical(async ()=>{
			let oldValue=this.value;
			await modbusWrite(this.modbusClient,this.address,value);
			this.value=await modbusRead(this.modbusClient,this.address);
			changed=(oldValue!==this.value);
		});

		if (changed)
			this.dispatchEvent(new Event("change"));
	}

	handleClose=()=>{
		this.modbusClient=null;
		this.close();
	}

	getValue() {
		return this.value;
	}

	close() {
		if (this.modbusClient) {
			this.modbusClient.close();
			this.modbusClient=null;
		}

		if (this.refreshTimeout) {
			clearTimeout(this.refreshTimeout);
			this.refreshTimeout=null;
		}

		this.dispatchEvent(new Event("close"));
	}
}

export async function openModbusRegisterConnection(options) {
	let register=new ModbusRegisterConnection(options);
	await register.connect();
	return register;
}