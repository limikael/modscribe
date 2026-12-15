import {useEffect, useState} from "react";

export function useEventListener(target, eventName, listener) {
	useEffect(()=>{
		if (target)
			target.addEventListener(eventName,listener);

		return (()=>{
			if (target)
				target.removeEventListener(eventName,listener);
		});
	},[target]);
}

export function useEventUpdate(target, eventName) {
	let [_,setDummy]=useState({});
	useEventListener(target,eventName,()=>setDummy({}));
}