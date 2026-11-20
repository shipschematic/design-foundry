import { Tldraw } from 'tldraw'
import 'tldraw/tldraw.css'
import { brandTheme, brandUiOverrides } from './brandTheme'

export default function App() {
	return (
		<div style={{ position: 'fixed', inset: 0 }}>
			<Tldraw
				themes={{ 'brand-lite': brandTheme }}
				initialTheme="brand-lite"
				overrides={brandUiOverrides}
			/>
		</div>
	)
}
