import ClientLayout from "../components/ClientLayout"

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-start p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">RunType</h1>
      <p className="text-gray-500 mb-8">Turn your running route into typographic art</p>
      <ClientLayout />
    </main>
  )
}
