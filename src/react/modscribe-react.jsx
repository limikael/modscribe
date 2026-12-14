import {useState} from "react";
import WebSocketJsonRpcClient from "../utils/WebSocketJsonRpcClient.js";

export function ModscribeProvider({children}) {
	let [client]=useState(()=>{
		let client=new WebSocketJsonRpcClient("ws://localhost:5173/modscribe");
		console.log(client);
		client.addEventListener("open",async ev=>{
			console.log("open...");
			let info=await client.getInfo();
			console.log(info);
		});

		return client;
	});
	return children;
}