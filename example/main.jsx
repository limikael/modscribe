import React from 'react';
import ReactDOM from 'react-dom/client';
import {ModscribeProvider} from "../src/react/modscribe-react.jsx";

function App() {
	return (
		<div>hello</div>
	);
}

ReactDOM.createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<ModscribeProvider>
			<App />
		</ModscribeProvider>
	</React.StrictMode>
);