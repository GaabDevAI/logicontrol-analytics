let
    Fonte = File.Contents(PastaDados & "\resumo.csv"),
    CSV = Csv.Document(Fonte, [Delimiter=",", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    Cabecalho = Table.PromoteHeaders(CSV, [PromoteAllScalars=true]),
    Tipos = Table.TransformColumnTypes(Cabecalho, {{"dia", type text}, {"turno", type text}, {"transportadora", type text}, {"pedidos", Int64.Type}, {"expedidos", Int64.Type}, {"pontuais", Int64.Type}, {"vencidos", Int64.Type}, {"ciclo", Int64.Type}, {"trabalho", Int64.Type}})
in
    Tipos
