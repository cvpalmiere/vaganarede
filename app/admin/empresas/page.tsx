"use client";

import { useState, useEffect } from "react";
import { Building2, Trash2, CheckCircle2, Clock } from "lucide-react";

type Empresa = {
  id: string;
  nomeFantasia: string;
  cnpj: string;
  status: "PENDENTE" | "APROVADA" | "REJEITADA";
};

export default function EmpresasPage() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [carregando, setCarregando] = useState(true);

  function carregar() {
    setCarregando(true);
    fetch("/api/admin/empresas/gestao")
      .then((res) => res.json())
      .then((data) => {
        setEmpresas(data.empresas || []);
        setCarregando(false);
      })
      .catch(() => setCarregando(false));
  }

  useEffect(carregar, []);

  async function alterarStatus(id: string, novoStatus: "APROVADA" | "PENDENTE") {
    await fetch("/api/admin/empresas/gestao", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: novoStatus }),
    });
    carregar();
  }

  const excluirEmpresa = async (id: string) => {
    if (!confirm("Tem a certeza que deseja excluir esta empresa definitivamente? Todos os dados vinculados serao apagados.")) return;
    setEmpresas((prev) => prev.filter((e) => e.id !== id));
    try {
      const response = await fetch("/api/admin/empresas/gestao", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) alert("Erro ao excluir.");
    } catch {
      alert("Erro de comunicacao.");
    }
  };

  const pendentes = empresas.filter((e) => e.status !== "APROVADA");
  const aprovadas = empresas.filter((e) => e.status === "APROVADA");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-deep-black">Empresas Registadas</h1>

      <div className="glass rounded-card p-6 border-2 border-electric-yellow bg-electric-yellow/10">
        <h2 className="font-bold text-deep-black mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-yellow-700" />
          Aguardando Aprovacao {pendentes.length > 0 && `(${pendentes.length})`}
        </h2>

        {carregando ? (
          <p className="text-gray-500 text-sm">A carregar registos...</p>
        ) : pendentes.length === 0 ? (
          <p className="text-gray-500 text-sm">Nenhuma empresa aguardando aprovacao no momento.</p>
        ) : (
          <div className="space-y-3">
            {pendentes.map((empresa) => (
              <div key={empresa.id} className="bg-white rounded-lg p-4 flex items-center justify-between border border-yellow-300">
                <div>
                  <p className="font-bold text-deep-black">{empresa.nomeFantasia}</p>
                  <p className="text-xs text-gray-500">{empresa.cnpj}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => alterarStatus(empresa.id, "APROVADA")}
                    className="flex items-center gap-1.5 bg-electric-yellow text-deep-black font-bold px-4 py-2 rounded-pill text-sm hover:bg-electric-yellow-dark transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Aprovar
                  </button>
                  <button
                    onClick={() => excluirEmpresa(empresa.id)}
                    title="Excluir Empresa"
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass rounded-card p-6 border border-white">
        <h2 className="font-bold text-deep-black mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5" />
          Empresas Aprovadas
        </h2>

        {carregando ? (
          <p className="text-gray-500 text-sm">A carregar registos...</p>
        ) : aprovadas.length === 0 ? (
          <div className="bg-gray-50 p-4 rounded-lg text-center border border-gray-100">
            <p className="text-gray-500 text-sm">Nenhuma empresa aprovada ainda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="pb-3 font-medium">Nome / Razao Social</th>
                  <th className="pb-3 font-medium">CNPJ</th>
                  <th className="pb-3 font-medium text-right">Acao</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {aprovadas.map((empresa) => (
                  <tr key={empresa.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 font-medium text-deep-black">{empresa.nomeFantasia}</td>
                    <td className="py-3 text-gray-500">{empresa.cnpj}</td>
                    <td className="py-3 flex justify-end gap-2">
                      <button
                        onClick={() => alterarStatus(empresa.id, "PENDENTE")}
                        title="Revogar aprovacao"
                        className="text-xs text-gray-500 hover:text-yellow-700 px-2"
                      >
                        Revogar
                      </button>
                      <button onClick={() => excluirEmpresa(empresa.id)} title="Excluir Empresa" className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
