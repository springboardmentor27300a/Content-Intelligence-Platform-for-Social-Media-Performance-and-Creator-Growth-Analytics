import { useEffect, useState } from "react";
import api from "../api/client";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/admin/users")
      .then(response => setUsers(response.data))
      .catch(err => setError(err.response?.data?.detail || "Unable to load users."));
  }, []);

  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>User management</h1><p className="muted">Accounts and roles currently stored in the database.</p></div></div>
      <section className="panel">
        {error ? <div className="error-message">{error}</div> : (
          <div className="table-scroll"><table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Assigned role</th></tr></thead>
            <tbody>{users.map(user => <tr key={user.id}><td>{user.id}</td><td>{user.name}</td><td>{user.email}</td><td><span className="role-chip">{user.role.replace("_", " ")}</span></td></tr>)}</tbody>
          </table></div>
        )}
        <p className="small-note">Role assignment is intentionally managed through the backend CLI in this starter. This prevents users from promoting their own accounts through the browser.</p>
      </section>
    </div>
  );
}
