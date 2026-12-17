import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { lines, landmarkStations, getLineStations, getStationLines } from './metro-lines'
import { byId } from './travel'
import { Picture, PlacePicture, Favorite } from './ui'

export default function Metro() {
  const [params, setParams] = useSearchParams()
  const lineId = params.get('line') || 'R'
  const line = lines.find(l => l.id === lineId) || lines[1]
  const stations = getLineStations(line.id)

  function selectLine(id) {
    const next = new URLSearchParams(params)
    next.set('line', id)
    setParams(next, { replace: true })
  }

  // 建立地標索引：station code -> place
  const stationLandmarks = {}
  for (const [placeId, mapping] of Object.entries(landmarkStations)) {
    const place = byId[placeId]
    if (place) {
      if (!stationLandmarks[mapping.station]) stationLandmarks[mapping.station] = []
      stationLandmarks[mapping.station].push(place)
    }
  }
  const lineLandmarks = stations.reduce((n, s) => n + (stationLandmarks[s.code]?.length || 0), 0)

  return (
    <section className="wrap page metro-page">
      <h1 className="heading">捷運線探索</h1>
      <p className="note">選擇一條捷運路線，沿線探索雙北景點。</p>

      {/* 路線選擇器 */}
      <div className="metro-lines">
        {lines.map(l => (
          <button
            key={l.id}
            className={`metro-line-btn ${lineId === l.id ? 'active' : ''}`}
            style={{ '--line-color': l.color }}
            onClick={() => selectLine(l.id)}
            aria-pressed={lineId === l.id}
          >
            <span className="line-badge" style={{ background: l.color }}>{l.id}</span>
            <span className="line-name">{l.name}</span>
          </button>
        ))}
      </div>

      {/* 路線資訊 */}
      <div className="metro-line-info paper" style={{ '--line-color': line.color }}>
        <div className="line-header">
          <span className="line-badge large" style={{ background: line.color }}>{line.id}</span>
          <div>
            <h2>{line.name}</h2>
            <small>{line.english}</small>
          </div>
        </div>
        <p className="line-stats">{stations.length} 個車站{lineLandmarks > 0 ? `・沿線 ${lineLandmarks} 個收錄景點` : ''}</p>
      </div>

      {/* 車站列表 */}
      <div className="metro-stations">
        {stations.map((station, index) => {
          const landmarks = stationLandmarks[station.code] || []
          const transferLines = getStationLines(station.code).filter(l => l.id !== line.id)
          const isBranch = line.branch && line.branch.stations.some(s => s.code === station.code)

          return (
            <div
              key={station.code}
              className={`metro-station ${landmarks.length ? 'has-landmark' : ''} ${isBranch ? 'branch-station' : ''}`}
            >
              <div className="station-marker">
                <span className="station-dot" style={{ background: line.color, color: line.color }} />
                {index < stations.length - 1 && (
                  <span className="station-line" style={{ background: line.color }} />
                )}
              </div>
              <div className="station-content">
                <div className="station-header">
                  <span className="station-code">{station.code}</span>
                  <h3>{station.name}站</h3>
                  {transferLines.length > 0 && (
                    <span className="transfer-badges">
                      {transferLines.map(l => (
                        <span key={l.id} className="transfer-badge" style={{ background: l.color }}>
                          {l.id}
                        </span>
                      ))}
                    </span>
                  )}
                </div>
                {isBranch && <small className="branch-label">支線</small>}

                {/* 地標卡片 */}
                {landmarks.length > 0 && (
                  <div className="station-landmarks">
                    {landmarks.map(place => (
                      <article key={place.id} className="postcard paper landmark-card">
                        <Link to={'/attractions/' + place.id}>
                          <PlacePicture place={place} />
                          <small>{place.area}</small>
                          <h4>{place.name}</h4>
                          <p>{place.intro?.slice(0, 60)}...</p>
                        </Link>
                        <Favorite place={place} />
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* 沒有地標的提示 */}
      {lineLandmarks === 0 && (
        <div className="empty">
          <Picture name="puzzled" />
          <p>這條路線目前沒有收錄的景點。</p>
          <Link className="peach" to="/attractions">探索所有景點 →</Link>
        </div>
      )}
    </section>
  )
}