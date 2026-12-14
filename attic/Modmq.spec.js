import {createServer} from 'node:net'
import {Aedes} from 'aedes'
import {serverListen} from "../src/utils/node-util.js";
import mqtt from "mqtt";

describe("Modmq",()=>{
	it("works",async ()=>{
		const aedes = await Aedes.createBroker();
		const server = createServer(aedes.handle);
		await serverListen(server, 1883);

		let client=await mqtt.connectAsync("mqtt://localhost:1883");

		await client.endAsync();
		await new Promise(resolve => server.close(resolve));
		await aedes.close();
	});
});
