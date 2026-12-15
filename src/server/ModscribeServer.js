import WebSocketJsonRpcServer from "../utils/WebSocketJsonRpcServer.js";
import ModbusRTU from "modbus-serial";
import ModbusWatch from "./ModbusWatch.js";
import {modbusRead, modbusWrite} from "../utils/modbus-util.js";
import ModscribeServerConnection from "./ModscribeServerConnection.js";

export default class ModscribeServer {
	constructor({pollInterval}={}) {
		this.pollInterval=pollInterval;
		if (!this.pollInterval)
			this.pollInterval=1000;

		this.rpcServer=new WebSocketJsonRpcServer(this.createHandler);
	}

	createHandler=(ws, request)=>{
		return new ModscribeServerConnection(this, ws, request);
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

export async function modscribeCreateListeningServer(port) {
	let server=new ModscribeServer();
	await server.listen(port);
	return server;
}