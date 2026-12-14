import WebSocketJsonRpcServer from "../utils/WebSocketJsonRpcServer.js";
import ModbusRTU from "modbus-serial";

class ModrpcServerHandler {
	async modbusRead({host, port, deviceId, address}) {
		let modbusClient=new ModbusRTU();
		modbusClient.setID(deviceId);
		await modbusClient.connectTCP(host,{port: port});
		address=Number(address);
		let res=await modbusClient.readHoldingRegisters(address-400001,1);
		await modbusClient.close();
		return res.data[0];
	}

	async modbusWrite({host, port, deviceId, address, value}) {
		let modbusClient=new ModbusRTU();
		modbusClient.setID(deviceId);
		await modbusClient.connectTCP(host,{port: port});
		address=Number(address);
		//console.log("writing");
		await modbusClient.writeRegister(address-400001,value);
		await modbusClient.close();
	}
}

export default class ModrpcServer {
	constructor() {
		this.rpcServer=new WebSocketJsonRpcServer(()=>{
			return new ModrpcServerHandler(this);
		});
	}

	async listen(port) {
		await this.rpcServer.listen(port);
	}

	async close() {
		await this.rpcServer.close();
	}
}