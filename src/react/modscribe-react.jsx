import {useState, useEffect, createContext, useContext} from "react";
import ModscribeClient from "../client/ModscribeClient.js";
import {useEventUpdate} from "../utils/react-util.jsx";

let ModscribeContext=createContext();

export function useSubscription(options) {
	let client=useContext(ModscribeContext);	
	let subscription=client.getSubscription(options);
	useEventUpdate(subscription,"change");

	return subscription;
}

export function ModscribeProvider({url, children}) {
	let [client]=useState(()=>new ModscribeClient(url));
	useEffect(()=>{
		let unmounted;
		setTimeout(()=>{
			//console.log("unmounted: "+unmounted);
			if (!unmounted)
				client.open();
		},0);

		return (()=>{
			unmounted=true;
			client.close();
		});
	});

	return (
		<ModscribeContext.Provider value={client}>
			{children}
		</ModscribeContext.Provider>
	);
}