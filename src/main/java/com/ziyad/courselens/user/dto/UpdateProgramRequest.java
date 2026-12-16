package com.ziyad.courselens.user.dto;

import com.ziyad.courselens.common.domain.Program;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateProgramRequest {

    @NotNull
    private Program program;

}
