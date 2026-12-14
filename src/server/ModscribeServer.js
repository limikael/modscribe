import WebSocketJsonRpcServer from "../utils/WebSocketJsonRpcServer.js";
import ModbusRTU from "modbus-serial";
import ModbusWatch from "./ModbusWatch.js";
import {modbusRead} from "../utils/modbus-util.js";

class ModscribeServerHandler {
	constructor(server, ws, request) {
		this.server=server;
		this.ws=ws;
		this.request=request;
		this.watches={};
		ws.addEventListener("close",()=>{
			for (let watchId of Object.keys(this.watches))
				this.removeWatch(watchId);
			//console.log("ws close..");
		});
	}

	async getInfo() {
		return ({
			info: 1234
		});
	}

	async modbusRead({host, port, deviceId, address}) {
		let modbusClient=new ModbusRTU();
		modbusClient.setID(deviceId);
		await modbusClient.connectTCP(host,{port: port});
		let value=await modbusRead(modbusClient,address);
		await modbusClient.close();
		return value;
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

	async createWatch({host, port, deviceId, address}) {
		let watch=new ModbusWatch({host, port, deviceId, address});
		watch.id=crypto.randomUUID();
		watch.addEventListener("change",this._handleWatchChange);
		this.watches[watch.id]=watch;
		return watch.id;
	}

	removeWatch(watchId) {
		if (!this.watches[watchId])
			return;

		let watch=this.watches[watchId];
		watch.removeEventListener("change",this._handleWatchChange);
		watch.close();
		delete this.watches[watchId];
	}

	_handleWatchChange=ev=>{
		let watch=ev.target;
		//console.log("watch change, t="+ev.target.value);
		this.ws.dispatchRemoteEvent(new CustomEvent("watchChange",{detail: {value: watch.value}}));
	}
}

export default class ModscribeServer {
	constructor() {
		this.rpcServer=new WebSocketJsonRpcServer(this.createHandler);
	}

	createHandler=(ws, request)=>{
		return new ModscribeServerHandler(this, ws, request);
	}

	async listen(port) {
		await this.rpcServer.listen(port);
	}

	async attachToHttpServer(httpServer, pathname) {
		await this.rpcServer.attachToHttpServer(httpServer,pathname);
	}

	async close() {
		await this.rpcServer.close();
	}
}