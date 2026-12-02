import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Amor en diciembre · 25 días contigo',description:'25 días, 25 sorpresas, un solo amor. Un diciembre escrito para ti.',robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>;}
