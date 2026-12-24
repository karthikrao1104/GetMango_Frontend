export function VarietyGridSkeleton({ count = 3 }) {
  return (
    <div className="variety-grid" aria-busy="true" aria-label="Loading mango varieties">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="variety-card" style={{ padding: 14, gap: 12 }}>
          <div className="skeleton" style={{ aspectRatio: '4 / 3', width: '100%' }} />
          <div className="skeleton" style={{ height: 22, width: '62%' }} />
          <div className="skeleton" style={{ height: 14, width: '90%' }} />
          <div className="skeleton" style={{ height: 20, width: '40%', marginTop: 8 }} />
        </div>
      ))}
    </div>
  )
}
