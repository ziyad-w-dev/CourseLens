package com.ziyad.courselens.user.dto;

import com.ziyad.courselens.common.domain.Track;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateTrackRequest {

    @NotNull
    private Track track;

}
