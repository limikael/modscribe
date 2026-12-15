import React, {useState} from 'react';
import ReactDOM from 'react-dom/client';
import {ModscribeProvider, useSubscription} from "../src/react/modscribe-react.jsx";

function App() {
	let subscription=useSubscription({host: "localhost", port: 1502, deviceId: 1, address: "400001"});
	let [writeValue,setWriteValue]=useState("");

	async function handleWriteClick() {
		await subscription.write(writeValue);
	}

	return (<>
		{subscription.connected && <>
			<div>Value: {subscription.value}</div>
			<div>
				Write: 
				<input type="text" value={writeValue} onChange={ev=>setWriteValue(ev.target.value)}/>
				<button onClick={handleWriteClick}>Write</button>
				<input type="range" min="1" max="100" value={subscription.value}
					onChange={ev=>subscription.value=ev.target.value}/>
			</div>
		</>}
	</>);
}

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<ModscribeProvider url="ws://localhost:5173/modscribe">
			<App />
		</ModscribeProvider>
	</React.StrictMode>
);