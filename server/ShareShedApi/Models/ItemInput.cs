using System.ComponentModel.DataAnnotations;

namespace ShareShedApi.Models;

public class ItemInput
{
    [Required(ErrorMessage = "Adj nevet a tárgynak.")]
    [MinLength(3, ErrorMessage = "A név legalább 3 betű legyen.")]
    public string Name { get; set; } = "";

    [MaxLength(200, ErrorMessage = "A leírás legfeljebb 200 betű lehet.")]
    public string Description { get; set; } = "";

    public ItemCategory Category { get; set; }

    [Range(0, int.MaxValue, ErrorMessage = "A kaució nem lehet negatív.")]
    public int Deposit { get; set; }
}
