import WebSocketJsonRpcServer from "../utils/WebSocketJsonRpcServer.js";
import ModbusRTU from "modbus-serial";

class ModrpcServerHandler {
	constructor(server, ws, request) {
		this.server=server;
		this.ws=ws;
		this.request=request;
		ws.addEventListener("close",()=>{
			console.log("ws close..");
		});
	}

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

	async modbusCreateWatch({host, port, deviceId, address}) {
		let watch=new ModrpcServerWatch({host, port, deviceId, address});

	}
}

export default class ModrpcServer {
	constructor() {
		this.rpcServer=new WebSocketJsonRpcServer((ws, request)=>{
			return new ModrpcServerHandler(this, ws, request);
		});
	}

	async listen(port) {
		await this.rpcServer.listen(port);
	}

	async close() {
		await this.rpcServer.close();
	}
}