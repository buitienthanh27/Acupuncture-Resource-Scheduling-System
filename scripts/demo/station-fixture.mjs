// Fixed test scenarios. Only the demo child runs them, on a new schema owned by sandbox().
export function stationFixture(pool){
  process.on('message',async command=>{
    if(!['deadlines','idle','absolute'].includes(command))return
    try{
      const result=command==='deadlines'?await pool.query(`
        UPDATE treatment_session_steps SET planned_range=tstzrange(lower(planned_range),
          lower(planned_range)+(date_trunc('milliseconds',now())+interval '3 seconds'-actual_started_at),'[)')
        WHERE status='IN_PROGRESS'`):await pool.query(`UPDATE user_sessions s SET
          last_seen_at=CASE WHEN $1='idle' THEN now()-interval '31 minutes' ELSE now() END,
          created_at=now()-interval '10 hours 1 minute',
          expires_at=CASE WHEN $1='absolute' THEN now()-interval '1 minute' ELSE expires_at END
        FROM users u WHERE u.id=s.user_id AND u.username=$2 AND s.revoked_at IS NULL`,
        [command,command==='idle'?'leader':'admin'])
      process.send({command,count:result.rowCount})
    }catch{process.send({command,count:-1})}
  })
}
